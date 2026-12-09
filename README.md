# ScholarSync

**Your Unified Academic Resource Ecosystem** — *Discover. Learn. Stay Ahead.*

ScholarSync is a full-stack academic resource management platform built for university students and authorized administrators. Students can discover, filter, preview, bookmark, download, and summarize academic study materials using Gemini AI, while administrators securely manage the academic PDF library.

---

## Technology Stack

- **Frontend:** React 18, Vite, JavaScript, Tailwind CSS, React Router, `@supabase/supabase-js`
- **Backend:** Python, FastAPI, Pydantic, `supabase` Python client, PyMuPDF (`fitz`), Google Gen AI Python SDK (`google-genai`)
- **Database, Auth & Storage:** Supabase PostgreSQL (with Row Level Security), Supabase Auth, Private Supabase Storage (`academic-resources`)
- **AI:** Google Gemini API (invoked exclusively from FastAPI)

---

## Project Folder Structure

```text
stitch_scholarsync_academic_resource_platform/
├── stitch_scholarsync_academic_resource_platform/   # Original untouched Stitch HTML files & design system
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql                   # Tables, triggers, RLS policies, private storage bucket
│   └── admin_provisioning.sql                       # Controlled SQL script to promote an admin user
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── dependencies.py
│   │   ├── routers/
│   │   │   ├── health.py
│   │   │   ├── resources.py
│   │   │   └── summarizer.py
│   │   ├── services/
│   │   │   ├── gemini_service.py
│   │   │   ├── pdf_service.py
│   │   │   └── supabase_service.py
│   │   ├── schemas/
│   │   └── utils/
│   ├── tests/
│   │   └── test_api.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites (Windows)

- **Node.js** 18+ (verified with Node v24.x)
- **Python** 3.11+ (verified with Python 3.15)
- A **Supabase** project (free tier works)
- A **Google Gemini API key** from Google AI Studio

> **Windows PowerShell Note:** If `npm` fails with `running scripts is disabled on this system`, use `npm.cmd` in PowerShell (e.g., `npm.cmd install`, `npm.cmd run dev`).

---

## 1. Supabase Project Configuration

### A. Run the Database & Storage SQL Migration

1. Open your Supabase project dashboard and go to **SQL Editor**.
2. Open [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) and execute the entire script.
3. Verify that the following were created:
   - Tables: `public.profiles`, `public.resources`, `public.bookmarks` (all with RLS enabled)
   - Triggers: `on_auth_user_created` (auto-creates `student` profile), `trg_prevent_role_escalation`
   - Private Storage bucket: `academic-resources` (25 MB limit, `application/pdf` only)

### B. Authentication & Redirect URLs Setup

1. In Supabase Dashboard, go to **Authentication → Providers → Email** and ensure **Email** provider is enabled.
2. Go to **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:5173`
   - **Redirect URLs:** Add:
     - `http://localhost:5173/login`
     - `http://localhost:5173/reset-password`
     - `http://localhost:5173/dashboard`
3. If email confirmation is enabled in your Supabase project, newly registered students will see the **Verify Your University Email** screen until they click the confirmation link.

### C. Secure Administrator Provisioning

Public registration always assigns the `student` role and cannot be bypassed via client requests or profile updates. To provision an authorized administrator:

1. Have the user register normally through `/signup` (or create the user in **Authentication → Users**).
2. Open **SQL Editor** in the Supabase Dashboard (runs as `postgres` / service role).
3. Run [`supabase/admin_provisioning.sql`](supabase/admin_provisioning.sql) after replacing `admin@university.edu` with the administrator's email:

```sql
update public.profiles
set role = 'admin'
where email = 'admin@university.edu';
```

---

## 2. Environment Variable Configuration

### Frontend (`frontend/.env`)

Copy the example file in PowerShell:

```powershell
Copy-Item frontend\.env.example frontend\.env
```

Edit `frontend\.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_ANON_KEY
VITE_API_BASE_URL=http://localhost:8000
```

### Backend (`backend/.env`)

Copy the example file in PowerShell:

```powershell
Copy-Item backend\.env.example backend\.env
```

Edit `backend\.env`:

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-3.5-flash-lite
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MAX_PDF_SIZE_MB=25
```

> **Security Reminder:** Never place `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` in `frontend/.env` or any `VITE_` variable.

---

## 3. Installation (Windows PowerShell)

### Frontend Installation

```powershell
Set-Location frontend
npm.cmd install
Set-Location ..
```

### Backend Installation

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Set-Location ..
```

---

## 4. Running the Application (Windows PowerShell)

Open **two PowerShell terminals** from the workspace root.

### Terminal 1 — Start FastAPI Backend

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify backend health in a browser or PowerShell:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
```

### Terminal 2 — Start React + Vite Frontend

```powershell
Set-Location frontend
npm.cmd run dev
```

Open `http://localhost:5173` in your browser.

---

## 5. Testing the Application

### Automated Backend Tests

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Production Build Verification

```powershell
Set-Location frontend
npm.cmd run build
```

### End-to-End Manual Checklist (with live Supabase + Gemini credentials)

1. **Signup & Login:** Create a student account at `/signup`, confirm email if enabled, and sign in at `/login`.
2. **Forgot / Reset Password:** Request a reset link at `/forgot-password` and complete recovery at `/reset-password`.
3. **Admin Provisioning & Resource Upload:** Promote an account via `supabase/admin_provisioning.sql`, sign in, visit `/admin`, and upload a text-based PDF. Verify edit and delete actions.
4. **Explore & Filters:** Search by title/subject and filter by subject, semester, and category on `/explore`.
5. **PDF Preview & Download:** Open a resource at `/resources/:id`, confirm signed-URL preview renders in the browser, and download the actual PDF.
6. **Bookmarks:** Bookmark and unbookmark resources across `/dashboard`, `/explore`, `/resources/:id`, and `/bookmarks`; sign out and back in to confirm persistence.
7. **AI Notes Summarizer:** Test summarizing both an uploaded PDF and an existing library resource at `/summarizer`, plus Copy Summary, Download Summary (`.txt`), and error handling for non-PDF or scanned image-only PDFs.

---

## Known Limitations

- **Scanned / Image-Only PDFs:** OCR is not included in this version; scanned PDFs without selectable text return a clear explanation asking for a text-based PDF.
- **Large Documents:** Documents exceeding ~80,000 characters are chunked up to 12 sections (`~960,000` characters) to stay within reasonable Gemini API latency and token limits.
- **Windows Application Control Compatibility:** On systems with Windows Smart App Control / Application Control blocking unsigned native binaries (`rollup.win32-x64-msvc.node` or PyMuPDF's `_mupdf.pyd`), `frontend/package.json` uses `"overrides": { "rollup": "npm:@rollup/wasm-node@^4.24.0" }` so Vite builds cleanly via WebAssembly, and `backend/app/services/pdf_service.py` uses `PyMuPDF` first with an automatic pure-Python `pypdf` fallback when `_mupdf.pyd` cannot load.
- **Live External Credentials:** Supabase Auth, Storage, PostgreSQL queries, and live Gemini responses require valid project credentials in `frontend/.env` and `backend/.env`.
