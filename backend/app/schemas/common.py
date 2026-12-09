from pydantic import BaseModel


class ErrorDetail(BaseModel):
    code: str
    message: str


class HealthResponse(BaseModel):
    status: str
    service: str
    supabase_configured: bool
    gemini_configured: bool
    gemini_model: str


class AuthenticatedUser(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
