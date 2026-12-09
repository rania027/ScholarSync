from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    max_pdf_size_mb: int = 25
    storage_bucket: str = "academic-resources"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def max_pdf_size_bytes(self) -> int:
        return self.max_pdf_size_mb * 1024 * 1024

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_supabase_configured(self) -> bool:
        return (
            bool(self.supabase_url)
            and bool(self.supabase_service_role_key)
            and "your_supabase" not in self.supabase_url.lower()
            and "your_supabase" not in self.supabase_service_role_key.lower()
        )

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key) and "your_gemini" not in self.gemini_api_key.lower()


@lru_cache
def get_settings() -> Settings:
    return Settings()
