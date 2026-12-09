from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile

from app.config import Settings, get_settings
from app.dependencies import get_current_user, require_admin
from app.schemas.common import AuthenticatedUser
from app.schemas.resources import ResourceResponse, SignedUrlResponse
from app.services.supabase_service import (
    SupabaseServiceError,
    create_resource_record,
    create_signed_url,
    delete_resource_pdf,
    delete_resource_record,
    get_resource_by_id,
    update_resource_record,
    upload_resource_pdf,
)
from app.utils.file_validation import FileValidationError, sanitize_filename, validate_pdf_bytes

router = APIRouter(prefix="/api", tags=["resources"])


@router.get("/resources/{resource_id}/signed-url", response_model=SignedUrlResponse)
def get_resource_signed_url(
    resource_id: str,
    download: bool = Query(default=False),
    current_user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> SignedUrlResponse:
    """Issue a short-lived signed Storage URL for an authenticated user."""
    _ = current_user
    try:
        resource = get_resource_by_id(resource_id, settings=settings)
        filename = sanitize_filename(resource.get("title"), fallback="resource.pdf")
        signed_url = create_signed_url(
            resource["file_path"],
            expires_in=300,
            download_filename=filename if download else None,
            settings=settings,
        )
    except SupabaseServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    return SignedUrlResponse(signed_url=signed_url, filename=filename, expires_in=300)


@router.post("/admin/resources", response_model=ResourceResponse, status_code=201)
async def admin_create_resource(
    title: str = Form(...),
    subject: str = Form(...),
    semester: str = Form(default=""),
    category: str = Form(default="Lecture Notes"),
    description: str = Form(default=""),
    file: UploadFile = File(...),
    admin_user: AuthenticatedUser = Depends(require_admin),
    settings: Settings = Depends(get_settings),
) -> ResourceResponse:
    """Admin-only endpoint to upload a PDF to private Storage and create a resource row."""
    clean_title = title.strip()
    clean_subject = subject.strip()
    if not clean_title or not clean_subject:
        raise HTTPException(
            status_code=400,
            detail={"code": "VALIDATION_ERROR", "message": "Title and subject are required."},
        )

    pdf_bytes = await file.read()
    try:
        validate_pdf_bytes(
            pdf_bytes,
            filename=file.filename,
            content_type=file.content_type,
            max_bytes=settings.max_pdf_size_bytes,
        )
    except FileValidationError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    safe_name = sanitize_filename(file.filename)
    storage_path = f"resources/{uuid4()}/{safe_name}"

    try:
        upload_resource_pdf(storage_path, pdf_bytes, settings=settings)
        record = create_resource_record(
            {
                "title": clean_title,
                "subject": clean_subject,
                "semester": semester.strip() or None,
                "category": category.strip() or None,
                "description": description.strip() or None,
                "file_path": storage_path,
                "file_size": len(pdf_bytes),
                "uploaded_by": admin_user.id,
            },
            settings=settings,
        )
    except SupabaseServiceError as exc:
        # Roll back uploaded storage object if DB insert fails
        delete_resource_pdf(storage_path, settings=settings)
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    return ResourceResponse(**record)


@router.patch("/admin/resources/{resource_id}", response_model=ResourceResponse)
async def admin_update_resource(
    resource_id: str,
    title: str = Form(...),
    subject: str = Form(...),
    semester: str = Form(default=""),
    category: str = Form(default="Lecture Notes"),
    description: str = Form(default=""),
    file: UploadFile | None = File(default=None),
    admin_user: AuthenticatedUser = Depends(require_admin),
    settings: Settings = Depends(get_settings),
) -> ResourceResponse:
    """Admin-only endpoint to update resource metadata and optionally replace the PDF."""
    _ = admin_user
    clean_title = title.strip()
    clean_subject = subject.strip()
    if not clean_title or not clean_subject:
        raise HTTPException(
            status_code=400,
            detail={"code": "VALIDATION_ERROR", "message": "Title and subject are required."},
        )

    try:
        existing = get_resource_by_id(resource_id, settings=settings)
    except SupabaseServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    update_payload: dict = {
        "title": clean_title,
        "subject": clean_subject,
        "semester": semester.strip() or None,
        "category": category.strip() or None,
        "description": description.strip() or None,
    }

    old_file_path = existing.get("file_path")
    new_file_path: str | None = None

    if file is not None and file.filename:
        pdf_bytes = await file.read()
        try:
            validate_pdf_bytes(
                pdf_bytes,
                filename=file.filename,
                content_type=file.content_type,
                max_bytes=settings.max_pdf_size_bytes,
            )
        except FileValidationError as exc:
            raise HTTPException(
                status_code=exc.status_code,
                detail={"code": exc.code, "message": exc.message},
            ) from exc

        safe_name = sanitize_filename(file.filename)
        new_file_path = f"resources/{uuid4()}/{safe_name}"
        try:
            upload_resource_pdf(new_file_path, pdf_bytes, settings=settings)
        except SupabaseServiceError as exc:
            raise HTTPException(
                status_code=exc.status_code,
                detail={"code": exc.code, "message": exc.message},
            ) from exc
        update_payload["file_path"] = new_file_path
        update_payload["file_size"] = len(pdf_bytes)

    try:
        updated = update_resource_record(resource_id, update_payload, settings=settings)
    except SupabaseServiceError as exc:
        if new_file_path:
            delete_resource_pdf(new_file_path, settings=settings)
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    if new_file_path and old_file_path and old_file_path != new_file_path:
        delete_resource_pdf(old_file_path, settings=settings)

    return ResourceResponse(**updated)


@router.delete("/admin/resources/{resource_id}")
def admin_delete_resource(
    resource_id: str,
    admin_user: AuthenticatedUser = Depends(require_admin),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Admin-only endpoint to delete a resource record and its Storage PDF."""
    _ = admin_user
    try:
        existing = get_resource_by_id(resource_id, settings=settings)
        delete_resource_record(resource_id, settings=settings)
    except SupabaseServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    if existing.get("file_path"):
        delete_resource_pdf(existing["file_path"], settings=settings)

    return {"deleted": True, "id": resource_id}
