from fastapi import Depends, Header, HTTPException, status

from app.config import Settings, get_settings
from app.schemas.common import AuthenticatedUser
from app.services.supabase_service import SupabaseServiceError, verify_access_token


def get_current_user(
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    """Extract Bearer token and verify user identity via Supabase Auth."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "MISSING_AUTH_TOKEN", "message": "Authentication required."},
        )

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "MISSING_AUTH_TOKEN", "message": "Authentication required."},
        )

    try:
        return verify_access_token(token, settings=settings)
    except SupabaseServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc


def require_admin(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> AuthenticatedUser:
    """Ensure the verified authenticated user holds the admin role in profiles."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "ADMIN_REQUIRED",
                "message": "Administrator privileges are required to perform this action.",
            },
        )
    return current_user
