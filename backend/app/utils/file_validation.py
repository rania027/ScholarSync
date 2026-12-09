import os
import re


class FileValidationError(Exception):
    """Raised when an uploaded file fails PDF validation."""

    def __init__(self, code: str, message: str, status_code: int = 400) -> None:
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def sanitize_filename(filename: str | None, fallback: str = "document.pdf") -> str:
    """Return a safe PDF filename without path traversal characters."""
    base = os.path.basename((filename or "").strip())
    if not base:
        return fallback
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    if not cleaned:
        return fallback
    if not cleaned.lower().endswith(".pdf"):
        cleaned = f"{cleaned}.pdf"
    return cleaned[:120]


def validate_pdf_bytes(
    data: bytes,
    filename: str | None,
    content_type: str | None,
    max_bytes: int,
) -> None:
    """Validate PDF file extension, MIME type, size limit, and magic header."""
    if not data:
        raise FileValidationError("EMPTY_FILE", "The uploaded PDF file is empty.")

    if len(data) > max_bytes:
        max_mb = max_bytes // (1024 * 1024)
        raise FileValidationError(
            "FILE_TOO_LARGE",
            f"The PDF exceeds the maximum allowed size of {max_mb} MB.",
            status_code=413,
        )

    lower_name = (filename or "").lower().strip()
    lower_ct = (content_type or "").lower().strip()
    allowed_ct = {"", "application/pdf", "application/x-pdf", "application/octet-stream"}

    if lower_name and not lower_name.endswith(".pdf"):
        raise FileValidationError(
            "INVALID_FILE_TYPE",
            "Only PDF files (.pdf) are supported.",
            status_code=415,
        )

    if lower_ct not in allowed_ct:
        raise FileValidationError(
            "INVALID_FILE_TYPE",
            "Invalid file MIME type. Please upload a valid PDF document.",
            status_code=415,
        )

    if b"%PDF-" not in data[:1024]:
        raise FileValidationError(
            "INVALID_PDF_HEADER",
            "The uploaded file is not a valid PDF document.",
            status_code=400,
        )
