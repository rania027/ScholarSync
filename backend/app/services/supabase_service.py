from functools import lru_cache
from typing import Any
from urllib.parse import urlparse

from supabase import Client, create_client

from app.config import Settings, get_settings
from app.schemas.common import AuthenticatedUser


class SupabaseServiceError(Exception):
    """Structured error raised by Supabase service operations."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message
        super().__init__(message)


@lru_cache(maxsize=1)
def _cached_client(url: str, service_key: str) -> Client:
    return create_client(url, service_key)


def get_supabase_admin(settings: Settings | None = None) -> Client:
    cfg = settings or get_settings()
    if not cfg.is_supabase_configured:
        raise SupabaseServiceError(
            503,
            "SUPABASE_NOT_CONFIGURED",
            "Supabase backend credentials are not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.",
        )
    return _cached_client(cfg.supabase_url, cfg.supabase_service_role_key)


def verify_access_token(token: str, settings: Settings | None = None) -> AuthenticatedUser:
    """Validate a Supabase JWT via Supabase Auth and return the trusted user + role."""
    client = get_supabase_admin(settings)
    try:
        user_resp = client.auth.get_user(token)
    except Exception as exc:
        raise SupabaseServiceError(
            401,
            "INVALID_TOKEN",
            "Your session is invalid or has expired. Please sign in again.",
        ) from exc

    user = getattr(user_resp, "user", None)
    if not user or not getattr(user, "id", None):
        raise SupabaseServiceError(
            401,
            "INVALID_TOKEN",
            "Your session is invalid or has expired. Please sign in again.",
        )

    user_id = str(user.id)
    email = getattr(user, "email", "") or ""
    role = "student"
    full_name = ""

    try:
        profile_resp = (
            client.table("profiles")
            .select("id, full_name, email, role")
            .eq("id", user_id)
            .maybe_single()
            .execute()
        )
        profile = getattr(profile_resp, "data", None)
        if isinstance(profile, dict):
            role = profile.get("role") or "student"
            full_name = profile.get("full_name") or ""
            email = profile.get("email") or email
    except Exception as exc:
        print(f"PROFILE LOOKUP ERROR: {type(exc).__name__}: {exc}")
        raise SupabaseServiceError(
            500,
            "PROFILE_LOOKUP_FAILED",
            "Unable to verify your account permissions."
        ) from exc

    return AuthenticatedUser(
        id=user_id,
        email=email,
        full_name=full_name,
        role=role,
    )


def get_resource_by_id(resource_id: str, settings: Settings | None = None) -> dict[str, Any]:
    client = get_supabase_admin(settings)
    try:
        resp = (
            client.table("resources")
            .select("*")
            .eq("id", resource_id)
            .maybe_single()
            .execute()
        )
    except Exception as exc:
        raise SupabaseServiceError(
            404,
            "RESOURCE_NOT_FOUND",
            "The requested academic resource could not be found.",
        ) from exc

    data = getattr(resp, "data", None)
    if not data:
        raise SupabaseServiceError(
            404,
            "RESOURCE_NOT_FOUND",
            "The requested academic resource does not exist.",
        )
    return data


def download_resource_pdf(file_path: str, settings: Settings | None = None) -> bytes:
    cfg = settings or get_settings()
    client = get_supabase_admin(cfg)
    try:
        data = client.storage.from_(cfg.storage_bucket).download(file_path)
    except Exception as exc:
        raise SupabaseServiceError(
            404,
            "STORAGE_FILE_NOT_FOUND",
            "The PDF file for this resource could not be retrieved from storage.",
        ) from exc

    if not isinstance(data, (bytes, bytearray)) or len(data) == 0:
        raise SupabaseServiceError(
            404,
            "STORAGE_FILE_EMPTY",
            "The stored PDF file is missing or empty.",
        )
    return bytes(data)


def create_signed_url(
    file_path: str,
    *,
    expires_in: int = 300,
    download_filename: str | None = None,
    settings: Settings | None = None,
) -> str:
    cfg = settings or get_settings()
    client = get_supabase_admin(cfg)
    options: dict[str, Any] = {}
    if download_filename:
        options["download"] = download_filename

    try:
        res = client.storage.from_(cfg.storage_bucket).create_signed_url(
            file_path,
            expires_in,
            options or None,
        )
    except Exception as exc:
        raise SupabaseServiceError(
            404,
            "SIGNED_URL_ERROR",
            "Unable to generate a secure access link for this PDF.",
        ) from exc

    signed_url = ""
    if isinstance(res, dict):
        signed_url = res.get("signedURL") or res.get("signedUrl") or res.get("signed_url") or ""

    if not signed_url:
        raise SupabaseServiceError(
            502,
            "SIGNED_URL_ERROR",
            "Storage did not return a valid signed URL.",
        )

    if signed_url.startswith("/"):
        parsed = urlparse(cfg.supabase_url)
        signed_url = f"{parsed.scheme}://{parsed.netloc}{signed_url}"

    return signed_url


def upload_resource_pdf(
    file_path: str,
    content: bytes,
    settings: Settings | None = None,
) -> None:
    cfg = settings or get_settings()
    client = get_supabase_admin(cfg)
    try:
        client.storage.from_(cfg.storage_bucket).upload(
            path=file_path,
            file=content,
            file_options={"content-type": "application/pdf", "upsert": "false"},
        )
    except Exception as exc:
        raise SupabaseServiceError(
            502,
            "STORAGE_UPLOAD_FAILED",
            "Failed to upload the PDF to academic storage.",
        ) from exc


def delete_resource_pdf(file_path: str, settings: Settings | None = None) -> None:
    cfg = settings or get_settings()
    client = get_supabase_admin(cfg)
    try:
        client.storage.from_(cfg.storage_bucket).remove([file_path])
    except Exception:
        # Best-effort cleanup; caller handles primary failure or logs safely
        pass


def create_resource_record(payload: dict[str, Any], settings: Settings | None = None) -> dict[str, Any]:
    client = get_supabase_admin(settings)
    try:
        resp = client.table("resources").insert(payload).execute()
        rows = getattr(resp, "data", None) or []
        if not rows:
            raise RuntimeError("Empty insert response")
        return rows[0]
    except Exception as exc:
        raise SupabaseServiceError(
            502,
            "RESOURCE_INSERT_FAILED",
            "Failed to save the resource metadata to the database.",
        ) from exc


def update_resource_record(
    resource_id: str,
    payload: dict[str, Any],
    settings: Settings | None = None,
) -> dict[str, Any]:
    client = get_supabase_admin(settings)
    try:
        resp = client.table("resources").update(payload).eq("id", resource_id).execute()
        rows = getattr(resp, "data", None) or []
        if not rows:
            raise SupabaseServiceError(404, "RESOURCE_NOT_FOUND", "Resource not found.")
        return rows[0]
    except SupabaseServiceError:
        raise
    except Exception as exc:
        raise SupabaseServiceError(
            502,
            "RESOURCE_UPDATE_FAILED",
            "Failed to update the resource metadata.",
        ) from exc


def delete_resource_record(resource_id: str, settings: Settings | None = None) -> None:
    client = get_supabase_admin(settings)
    try:
        client.table("resources").delete().eq("id", resource_id).execute()
    except Exception as exc:
        raise SupabaseServiceError(
            502,
            "RESOURCE_DELETE_FAILED",
            "Failed to delete the resource from the database.",
        ) from exc
