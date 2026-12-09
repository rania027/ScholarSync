from pydantic import BaseModel


class ResourceResponse(BaseModel):
    id: str
    title: str
    subject: str
    semester: str | None = None
    category: str | None = None
    description: str | None = None
    file_path: str
    file_size: int | None = None
    uploaded_by: str | None = None
    created_at: str | None = None
    updated_at: str | None = None


class SignedUrlResponse(BaseModel):
    signed_url: str
    filename: str
    expires_in: int
