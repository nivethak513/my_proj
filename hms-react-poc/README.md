# HMS - Hospital Management System

A modern, full-stack Hospital Management System (HMS) built with a decoupled architecture featuring a **FastAPI** backend and a **React/Vite** frontend.

## 🏗️ Project Structure

```text
.
├── backend/                # FastAPI Application
│   ├── app/                # Application source code
│   │   ├── auth/           # Authentication & JWT logic
│   │   ├── models/         # SQLAlchemy database models
│   │   ├── routes/         # API endpoints (v1)
│   │   ├── schemas/        # Pydantic validation schemas
│   │   ├── services/       # Business logic (CRUD)
│   │   └── database.py     # Connection factory & Engine
│   ├── alembic/            # Database migrations
│   ├── venv/               # Python virtual environment
│   ├── seed.py             # Admin user seeding script
│   └── requirements.txt    # Python dependencies
├── src/                    # React Frontend source
│   ├── api/                # API client modules (FastAPI integration)
│   ├── components/         # UI components (shadcn/ui)
│   ├── hooks/              # Custom React hooks & TanStack Query
│   ├── pages/              # Main view containers
│   ├── lib/                # Shared utilities
│   └── integrations/       # External service configurations
├── public/                 # Static assets
└── docs/                   # Documentation (Architecture, API, etc.)
```

## 🚀 Getting Started

**Prerequisites:** Install all dependencies before running the app — **backend**: Python deps via `pip`; **frontend**: install all Node modules with `npm install` (from project root) before running the frontend.

### Backend Setup

1. **Navigate to backend and setup venv**:
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate
   ```
2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```
3. **Configure Environment**:
   Create a `.env` file based on `.env.example`.
4. **Run Migrations & Seed**:
   ```bash
   alembic upgrade head
   python seed.py
   ```
5. **Start Backend** (from `backend/` with venv active):
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   - **Backend URL**: http://localhost:8000  
   - **API docs**: http://localhost:8000/docs

### Frontend Setup

1. **Install all Node modules** (from project root). This is required before running the frontend:
   ```bash
   npm install
   ```
2. **Configure Environment**:
   Ensure `.env` contains `VITE_API_URL=http://localhost:8000` (backend URL).
3. **Start Frontend** (from project root):
   ```bash
   npm run dev
   ```
   - **Frontend URL**: http://localhost:8080

### Running the application

| Service   | Command (from directory below) | URL                    | Port |
|----------|--------------------------------|------------------------|------|
| **Backend**  | `uvicorn app.main:app --reload --port 8000` | http://localhost:8000 | 8000 |
| **Frontend** | `npm run dev`                  | http://localhost:8080 | 8080 |

Start the **backend** first (so the API is available), then start the **frontend**. Open http://localhost:8080 in the browser to use the app.

## 🛠️ Technology Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui.
- **Backend**: FastAPI, SQLAlchemy 2.0 (Async), Alembic, Pydantic V2.
- **Database**: PostgreSQL (Supabase / Self-hosted).
- **State Management**: TanStack Query (React Query).
- **Authentication**: JWT (JSON Web Tokens) with secure password hashing.

## 📋 Features

- **Dashboard**: Real-time stats and activity tracking.
- **Patient Care**: MRN management, Visits (ADT), Clinical Notes, Vitals, Allergies.
- **Diagnostics**: Laboratory (Orders, Results, Samples) and Radiology (Imaging, Reports).
- **Medications**: Electronic orders, MAR (Administration Record).
- **Operations**: Billing, Insurance Claims, Queue Management.
- **Administration**: RBAC (Role Based Access Control), User Management, Settings, Audit Logs.

## ☁️ Deploy on Render

You can deploy both the **backend** (Web Service) and **frontend** (Static Site) on [Render](https://render.com). Deploy the backend first so you have its URL for the frontend.

### 1. Database (PostgreSQL)

1. In the Render dashboard, go to **Dashboard → New + → PostgreSQL**.
2. Create a database (e.g. `hms-db`), choose a region, and create it.
3. Copy the **Internal Database URL** (or **External** if your services use it). You’ll use this as `DATABASE_URL` for the backend.

### 2. Backend (Web Service)

1. **Dashboard → New + → Web Service**.
2. Connect your GitHub repo and select this repository.
3. Configure:
   - **Name**: e.g. `hms-api`
   - **Region**: Same as the database (e.g. Oregon).
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. **Environment** (Environment tab):
   - `DATABASE_URL` = your Render PostgreSQL URL (use **Internal** if backend and DB are in same region).
   - `JWT_SECRET_KEY` = a long random string (e.g. from `openssl rand -hex 32`).
   - `CORS_ORIGINS` = `https://your-frontend-app-name.onrender.com` (replace with your actual frontend URL after you create it; you can add multiple origins comma-separated).
5. Deploy. Note the backend URL, e.g. `https://hms-api.onrender.com`.

**Run migrations and seed** (once) via **Shell** in the backend service, or a one-off job:
   ```bash
   alembic upgrade head
   python seed.py
   ```

### 3. Frontend (Static Site)

1. **Dashboard → New + → Static Site**.
2. Connect the same GitHub repo.
3. Configure:
   - **Name**: e.g. `hms-app`
   - **Root Directory**: leave empty (repo root).
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. **Environment** (Environment tab):
   - `VITE_API_URL` = your backend URL, e.g. `https://hms-api.onrender.com` (no trailing slash).
5. Deploy.

### 4. Point frontend at backend and CORS

- In the **backend** service, set `CORS_ORIGINS` to your frontend URL (e.g. `https://hms-app.onrender.com`). Add `http://localhost:8080` if you still need local dev.
- If you created the frontend first, set **Frontend** env `VITE_API_URL` to your backend URL and trigger a new deploy so the build picks it up.

After both are deployed, open your Static Site URL (e.g. `https://hms-app.onrender.com`) to use the app.

## 📄 Documentation

For detailed analysis and implementation plans, see:
- [HMS Architecture Analysis](./docs/HMS_Architecture_Analysis.md)

## License
Private / Proprietary
