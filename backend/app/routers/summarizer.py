from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.config import Settings, get_settings
from app.dependencies import get_current_user
from app.schemas.common import AuthenticatedUser
from app.schemas.summarizer import SummarizeResponse
from app.services.gemini_service import GeminiServiceError, summarize_academic_pdf
from app.services.pdf_service import PdfExtractionError, extract_text_from_pdf
from app.services.supabase_service import (
    SupabaseServiceError,
    download_resource_pdf,
    get_resource_by_id,
)
from app.utils.file_validation import FileValidationError, validate_pdf_bytes

router = APIRouter(prefix="/api", tags=["summarizer"])


@router.post("/summarize", response_model=SummarizeResponse)
async def summarize_notes(
    file: UploadFile | None = File(default=None),
    resource_id: str | None = Form(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> SummarizeResponse:
    """Extract text from an uploaded or library PDF and summarize it via Gemini."""
    _ = current_user  # Authenticated identity verified via dependency

    if file is None and not (resource_id and resource_id.strip()):
        raise HTTPException(
            status_code=400,
            detail={
                "code": "MISSING_SOURCE",
                "message": "Please upload a PDF file or select an academic resource to summarize.",
            },
        )

    if file is not None and resource_id and resource_id.strip():
        raise HTTPException(
            status_code=400,
            detail={
                "code": "AMBIGUOUS_SOURCE",
                "message": "Provide either an uploaded PDF file or a resource ID, not both.",
            },
        )

    pdf_bytes: bytes
    document_title: str

    if file is not None:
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
        document_title = (file.filename or "Uploaded Academic PDF").rsplit(".", 1)[0]
    else:
        clean_id = (resource_id or "").strip()
        try:
            resource = get_resource_by_id(clean_id, settings=settings)
            pdf_bytes = download_resource_pdf(resource["file_path"], settings=settings)
        except SupabaseServiceError as exc:
            raise HTTPException(
                status_code=exc.status_code,
                detail={"code": exc.code, "message": exc.message},
            ) from exc
        document_title = resource.get("title") or "Academic Resource"

    try:
        extraction = extract_text_from_pdf(pdf_bytes)
    except PdfExtractionError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    try:
        summary, chunked = summarize_academic_pdf(
            settings=settings,
            document_title=document_title,
            pages=extraction.pages,
            full_text=extraction.text,
        )
    except GeminiServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    return SummarizeResponse(
        document_title=document_title,
        page_count=extraction.page_count,
        char_count=extraction.char_count,
        chunked=chunked,
        summary=summary,
    )
