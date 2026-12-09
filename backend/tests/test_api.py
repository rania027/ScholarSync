import io
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.dependencies import get_current_user
from app.main import app
from app.schemas.common import AuthenticatedUser
from app.schemas.summarizer import DefinitionItem, SummaryContent


def _make_minimal_pdf(text: str = "") -> bytes:
    """Build a valid single-page PDF in pure Python for tests."""
    escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream_content = f"BT /F1 12 Tf 72 720 Td ({escaped}) Tj ET" if escaped else ""
    stream_bytes = stream_content.encode("latin-1")

    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        (
            b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"
        ),
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        (
            f"5 0 obj\n<< /Length {len(stream_bytes)} >>\nstream\n".encode("latin-1")
            + stream_bytes
            + b"\nendstream\nendobj\n"
        ),
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)

    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    pdf.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        pdf.extend(f"{off:010d} 00000 n \n".encode("latin-1"))

    pdf.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_offset}\n%%EOF\n"
        ).encode("latin-1")
    )
    return bytes(pdf)


def test_health_endpoint():
    client = TestClient(app)
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["service"] == "ScholarSync API"
    assert "gemini_configured" in body
    assert "supabase_configured" in body


def test_protected_endpoints_require_auth():
    client = TestClient(app)
    resp1 = client.post("/api/summarize")
    assert resp1.status_code == 401
    resp2 = client.delete("/api/admin/resources/00000000-0000-0000-0000-000000000001")
    assert resp2.status_code == 401


def test_student_cannot_access_admin_endpoint():
    student = AuthenticatedUser(
        id="student-1",
        email="student@university.edu",
        full_name="Maya Lin",
        role="student",
    )
    app.dependency_overrides[get_current_user] = lambda: student
    try:
        client = TestClient(app)
        resp = client.delete("/api/admin/resources/00000000-0000-0000-0000-000000000001")
        assert resp.status_code == 403
        assert resp.json()["detail"]["code"] == "ADMIN_REQUIRED"
    finally:
        app.dependency_overrides.clear()


def test_summarize_rejects_non_pdf_file():
    student = AuthenticatedUser(
        id="student-1",
        email="student@university.edu",
        full_name="Maya Lin",
        role="student",
    )
    app.dependency_overrides[get_current_user] = lambda: student
    try:
        client = TestClient(app)
        resp = client.post(
            "/api/summarize",
            files={"file": ("notes.txt", io.BytesIO(b"plain text"), "text/plain")},
        )
        assert resp.status_code == 415
        assert resp.json()["detail"]["code"] == "INVALID_FILE_TYPE"
    finally:
        app.dependency_overrides.clear()


def test_summarize_rejects_scanned_pdf_without_text():
    student = AuthenticatedUser(
        id="student-1",
        email="student@university.edu",
        full_name="Maya Lin",
        role="student",
    )
    app.dependency_overrides[get_current_user] = lambda: student
    try:
        client = TestClient(app)
        blank_pdf = _make_minimal_pdf("")
        resp = client.post(
            "/api/summarize",
            files={"file": ("scanned.pdf", io.BytesIO(blank_pdf), "application/pdf")},
        )
        assert resp.status_code == 422
        assert resp.json()["detail"]["code"] == "SCANNED_PDF_NO_TEXT"
    finally:
        app.dependency_overrides.clear()


def test_summarize_missing_gemini_key_returns_503():
    student = AuthenticatedUser(
        id="student-1",
        email="student@university.edu",
        full_name="Maya Lin",
        role="student",
    )
    no_key_settings = Settings(gemini_api_key="")
    app.dependency_overrides[get_current_user] = lambda: student
    app.dependency_overrides[get_settings] = lambda: no_key_settings
    try:
        client = TestClient(app)
        pdf_bytes = _make_minimal_pdf(
            "Database Normalization ensures relational tables avoid update anomalies through 1NF, 2NF, 3NF, and BCNF."
        )
        resp = client.post(
            "/api/summarize",
            files={"file": ("db_notes.pdf", io.BytesIO(pdf_bytes), "application/pdf")},
        )
        assert resp.status_code == 503
        assert resp.json()["detail"]["code"] == "GEMINI_NOT_CONFIGURED"
    finally:
        app.dependency_overrides.clear()


def test_summarize_success_with_pdf_extraction_and_gemini_service(monkeypatch):
    student = AuthenticatedUser(
        id="student-1",
        email="student@university.edu",
        full_name="Maya Lin",
        role="student",
    )
    app.dependency_overrides[get_current_user] = lambda: student

    def fake_summarize(*, settings, document_title, pages, full_text):
        assert "Boyce-Codd Normal Form" in full_text
        return (
            SummaryContent(
                overview="Covers relational normalization from 1NF to BCNF.",
                important_topics=["Functional Dependencies", "BCNF"],
                key_points=["Every determinant in BCNF is a superkey."],
                important_definitions=[
                    DefinitionItem(
                        term="Superkey",
                        definition="Attributes that uniquely identify tuples in a relation.",
                    )
                ],
            ),
            False,
        )

    monkeypatch.setattr("app.routers.summarizer.summarize_academic_pdf", fake_summarize)
    try:
        client = TestClient(app)
        pdf_bytes = _make_minimal_pdf(
            "Lecture Notes: Boyce-Codd Normal Form (BCNF) and functional dependencies in relational databases."
        )
        resp = client.post(
            "/api/summarize",
            files={"file": ("bcnf_lecture.pdf", io.BytesIO(pdf_bytes), "application/pdf")},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["document_title"] == "bcnf_lecture"
        assert body["page_count"] == 1
        assert body["summary"]["overview"].startswith("Covers relational normalization")
        assert len(body["summary"]["important_definitions"]) == 1
    finally:
        app.dependency_overrides.clear()
