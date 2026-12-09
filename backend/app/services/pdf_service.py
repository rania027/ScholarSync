from dataclasses import dataclass
from io import BytesIO
import re


class PdfExtractionError(Exception):
    """Raised when text cannot be extracted from a PDF."""

    def __init__(self, code: str, message: str, status_code: int = 422) -> None:
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(message)


@dataclass
class PdfExtractionResult:
    text: str
    page_count: int
    pages: list[str]
    char_count: int


_MIN_MEANINGFUL_CHARS = 40


def _clean_page_text(raw_text: str) -> str:
    cleaned = re.sub(r"[ \t]+\n", "\n", raw_text or "")
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    return cleaned


def _finalize_pages(pages: list[str]) -> PdfExtractionResult:
    page_count = len(pages)
    if page_count == 0:
        raise PdfExtractionError("EMPTY_PDF", "This PDF contains no pages.", status_code=422)

    combined = "\n\n".join(
        f"[Page {i + 1}]\n{text}" for i, text in enumerate(pages) if text
    ).strip()

    meaningful_chars = len(re.sub(r"\s+", "", combined))
    if meaningful_chars < _MIN_MEANINGFUL_CHARS:
        raise PdfExtractionError(
            "SCANNED_PDF_NO_TEXT",
            (
                "This PDF appears to be a scanned document or image-only file with no "
                "selectable text. OCR is not supported in this version; please upload a "
                "text-based PDF."
            ),
            status_code=422,
        )

    return PdfExtractionResult(
        text=combined,
        page_count=page_count,
        pages=pages,
        char_count=len(combined),
    )


def _extract_with_pymupdf(pdf_bytes: bytes) -> PdfExtractionResult:
    import fitz  # PyMuPDF

    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        raise PdfExtractionError(
            "INVALID_PDF",
            "Unable to open this PDF file. It may be corrupted or not a valid PDF.",
            status_code=422,
        ) from exc

    try:
        if doc.is_encrypted and not doc.authenticate(""):
            raise PdfExtractionError(
                "UNREADABLE_PDF",
                "This PDF is password-protected or encrypted and cannot be read.",
                status_code=422,
            )

        pages = [_clean_page_text(doc.load_page(idx).get_text("text") or "") for idx in range(doc.page_count)]
        return _finalize_pages(pages)
    finally:
        doc.close()


def _extract_with_pypdf(pdf_bytes: bytes) -> PdfExtractionResult:
    from pypdf import PdfReader

    try:
        reader = PdfReader(BytesIO(pdf_bytes))
    except Exception as exc:
        raise PdfExtractionError(
            "INVALID_PDF",
            "Unable to open this PDF file. It may be corrupted or not a valid PDF.",
            status_code=422,
        ) from exc

    if reader.is_encrypted:
        try:
            if reader.decrypt("") == 0:
                raise PdfExtractionError(
                    "UNREADABLE_PDF",
                    "This PDF is password-protected or encrypted and cannot be read.",
                    status_code=422,
                )
        except PdfExtractionError:
            raise
        except Exception as exc:
            raise PdfExtractionError(
                "UNREADABLE_PDF",
                "This PDF is password-protected or encrypted and cannot be read.",
                status_code=422,
            ) from exc

    pages = [_clean_page_text(page.extract_text() or "") for page in reader.pages]
    return _finalize_pages(pages)


def extract_text_from_pdf(pdf_bytes: bytes) -> PdfExtractionResult:
    """Extract selectable text from PDF bytes using PyMuPDF (with pure-Python fallback if native DLL is blocked)."""
    if not pdf_bytes:
        raise PdfExtractionError("EMPTY_PDF", "The provided PDF file is empty.", status_code=400)

    try:
        import fitz  # noqa: F401
    except (ImportError, OSError):
        return _extract_with_pypdf(pdf_bytes)

    return _extract_with_pymupdf(pdf_bytes)
