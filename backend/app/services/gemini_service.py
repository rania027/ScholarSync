
import json
import time
from typing import Iterable

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import ValidationError

from app.config import Settings
from app.schemas.summarizer import SummaryContent


class GeminiServiceError(Exception):
    """Structured error raised when Gemini summarization fails."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message
        super().__init__(message)


_CHUNK_CHAR_LIMIT = 80_000
_MAX_CHUNKS = 12
_MAX_RETRIES = 3

_SYSTEM_INSTRUCTION = (
    "You are an academic study assistant for university students. "
    "Generate accurate, clear, student-friendly structured summaries strictly grounded "
    "in the supplied document text. "
    "Never invent facts, examples, citations, or definitions not supported by the source text. "
    "Preserve important technical concepts and terminology."
)


def _split_pages_into_chunks(
    pages: Iterable[str],
    max_chars: int = _CHUNK_CHAR_LIMIT,
) -> list[str]:
    """Group page texts into bounded chunks without breaking mid-page unnecessarily."""
    chunks: list[str] = []
    current_parts: list[str] = []
    current_len = 0

    for idx, page_text in enumerate(pages, start=1):
        if not page_text:
            continue

        tagged = f"[Page {idx}]\n{page_text}"

        if len(tagged) > max_chars:
            if current_parts:
                chunks.append("\n\n".join(current_parts))
                current_parts = []
                current_len = 0

            for start in range(0, len(tagged), max_chars):
                chunks.append(tagged[start:start + max_chars])
            continue

        if current_len + len(tagged) + 2 > max_chars and current_parts:
            chunks.append("\n\n".join(current_parts))
            current_parts = [tagged]
            current_len = len(tagged)
        else:
            current_parts.append(tagged)
            current_len += len(tagged) + 2

    if current_parts:
        chunks.append("\n\n".join(current_parts))

    return chunks[:_MAX_CHUNKS]


def _map_genai_error(exc: Exception) -> GeminiServiceError:
    """Translate Google Gen AI SDK or network exceptions into safe HTTP responses."""

    if isinstance(exc, GeminiServiceError):
        return exc

    if isinstance(exc, genai_errors.APIError):
        code_num = getattr(exc, "code", None)
        msg_lower = str(exc).lower()

        print(
            f"GEMINI API ERROR | "
            f"HTTP: {code_num} | "
            f"Type: {type(exc).__name__} | "
            f"Message: {exc}"
        )

        if code_num in (401, 403):
            return GeminiServiceError(
                502,
                "GEMINI_AUTH_ERROR",
                "Gemini authentication failed. Check the backend API key and project access.",
            )

        if code_num == 429 or any(
            phrase in msg_lower
            for phrase in ("quota", "resource_exhausted", "rate limit")
        ):
            return GeminiServiceError(
                429,
                "GEMINI_QUOTA_EXCEEDED",
                "Gemini API quota or rate limit exceeded. Please try again later.",
            )

        if code_num == 404 or "model not found" in msg_lower:
            return GeminiServiceError(
                502,
                "GEMINI_MODEL_UNAVAILABLE",
                "The configured Gemini model was not found or is unavailable to this project.",
            )

        if code_num in (500, 502, 503, 504):
            return GeminiServiceError(
                503,
                "GEMINI_SERVICE_UNAVAILABLE",
                "Gemini is temporarily unavailable. Please try again shortly.",
            )

        return GeminiServiceError(
            502,
            "GEMINI_API_ERROR",
            "Gemini returned an unexpected API error. Check backend logs.",
        )

    if isinstance(exc, (TimeoutError, ConnectionError, OSError)):
        return GeminiServiceError(
            504,
            "GEMINI_NETWORK_ERROR",
            "Could not reach Gemini due to a network or timeout error.",
        )

    if isinstance(exc, (json.JSONDecodeError, ValidationError, ValueError)):
        return GeminiServiceError(
            502,
            "GEMINI_MALFORMED_RESPONSE",
            "Gemini returned an unreadable summary response.",
        )

    print(f"GEMINI UNEXPECTED ERROR: {type(exc).__name__}: {exc}")

    return GeminiServiceError(
        502,
        "GEMINI_UNKNOWN_ERROR",
        "An unexpected error occurred while generating the AI summary.",
    )


def _generate_with_retry(
    client: genai.Client,
    model: str,
    prompt: str,
):
    """Retry temporary Gemini server errors with exponential backoff."""

    for attempt in range(_MAX_RETRIES + 1):
        start_time = time.perf_counter()

        try:
            response = client.models.generate_content(
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=_SYSTEM_INSTRUCTION,
                    temperature=0.2,
                    response_mime_type="application/json",
                    response_schema=SummaryContent,
                ),
            )

            print(
                f"Gemini API processing time: "
                f"{time.perf_counter() - start_time:.2f} seconds"
            )

            return response

        except genai_errors.APIError as exc:
            elapsed = time.perf_counter() - start_time

            print(
                f"Gemini API attempt {attempt + 1} failed "
                f"after {elapsed:.2f} seconds: {exc}"
            )

            code_num = getattr(exc, "code", None)

            if code_num not in (500, 502, 503, 504):
                raise

            if attempt == _MAX_RETRIES:
                raise

            wait_time = 2 ** (attempt + 1)

            print(
                f"Gemini temporarily unavailable. "
                f"Retrying in {wait_time} seconds..."
            )

            time.sleep(wait_time)

    raise RuntimeError("Gemini retry attempts exhausted.")


def _call_structured_summary(
    client: genai.Client,
    model: str,
    prompt: str,
) -> SummaryContent:
    """Call Gemini and parse a validated SummaryContent JSON payload."""

    try:
        response = _generate_with_retry(client, model, prompt)

    except Exception as exc:
        raise _map_genai_error(exc) from exc

    parsed = getattr(response, "parsed", None)

    if isinstance(parsed, SummaryContent):
        return parsed

    raw_text = getattr(response, "text", None) or ""

    if not raw_text.strip():
        raise GeminiServiceError(
            502,
            "GEMINI_MALFORMED_RESPONSE",
            "The AI service returned an empty summary response.",
        )

    try:
        data = json.loads(raw_text)
        return SummaryContent.model_validate(data)

    except (json.JSONDecodeError, ValidationError, ValueError) as exc:
        print(f"Gemini response parsing failed: {type(exc).__name__}: {exc}")
        raise _map_genai_error(exc) from exc


def summarize_academic_pdf(
    *,
    settings: Settings,
    document_title: str,
    pages: list[str],
    full_text: str,
) -> tuple[SummaryContent, bool]:
    """Summarize extracted academic PDF text using Gemini, chunking large documents."""

    if not settings.is_gemini_configured:
        raise GeminiServiceError(
            503,
            "GEMINI_NOT_CONFIGURED",
            "Gemini API key is not configured on the backend. Set GEMINI_API_KEY in backend/.env.",
        )

    client = genai.Client(api_key=settings.gemini_api_key)

    if len(full_text) <= _CHUNK_CHAR_LIMIT:
        prompt = (
            f"Document Title: {document_title}\n\n"
            "Produce a structured academic study summary using ONLY the document text below.\n"
            "Requirements:\n"
            "1. overview: A concise 2-4 sentence overview of what the material teaches.\n"
            "2. important_topics: 4-8 key topics or sections covered.\n"
            "3. key_points: 5-10 essential concepts, findings, formulas, or takeaways.\n"
            "4. important_definitions: 3-8 important terms and their exact definitions from the text.\n\n"
            f"DOCUMENT TEXT:\n{full_text}"
        )

        summary = _call_structured_summary(
            client,
            settings.gemini_model,
            prompt,
        )

        return summary, False

    chunks = _split_pages_into_chunks(
        pages,
        max_chars=_CHUNK_CHAR_LIMIT,
    )

    section_summaries: list[str] = []

    for index, chunk_text in enumerate(chunks, start=1):
        chunk_prompt = (
            f"Document Title: {document_title} (Section {index} of {len(chunks)})\n\n"
            "Extract the key study notes strictly from this section.\n\n"
            f"SECTION TEXT:\n{chunk_text}"
        )

        partial = _call_structured_summary(
            client,
            settings.gemini_model,
            chunk_prompt,
        )

        defs_formatted = "; ".join(
            f"{definition.term}: {definition.definition}"
            for definition in partial.important_definitions
        )

        section_summaries.append(
            f"--- Section {index} ---\n"
            f"Overview: {partial.overview}\n"
            f"Topics: {', '.join(partial.important_topics)}\n"
            f"Key Points: {' | '.join(partial.key_points)}\n"
            f"Definitions: {defs_formatted}"
        )

    synthesis_prompt = (
        f"Document Title: {document_title}\n\n"
        "Combine the section summaries below (all derived from the same academic PDF) into one "
        "coherent, non-repetitive structured study summary without adding outside facts.\n\n"
        + "\n\n".join(section_summaries)
    )

    final_summary = _call_structured_summary(
        client,
        settings.gemini_model,
        synthesis_prompt,
    )

    return final_summary, True
