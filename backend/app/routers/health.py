from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.schemas.common import HealthResponse

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return service health and safe configuration readiness flags."""
    return HealthResponse(
        status="ok",
        service="ScholarSync API",
        supabase_configured=settings.is_supabase_configured,
        gemini_configured=settings.is_gemini_configured,
        gemini_model=settings.gemini_model,
    )
