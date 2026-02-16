# HMS Architecture Overview
> Updated: 2026-02-16 | Version: 2.0

---

## Table of Contents
1. [System Overview](#1-system-overview)
2. [System Topology](#2-system-topology)
3. [Technology Stack](#3-technology-stack)
4. [Application Modules](#4-application-modules)
5. [Backend Architecture (FastAPI)](#5-backend-architecture-fastapi)
6. [Frontend Architecture (React + Vite)](#6-frontend-architecture-react--vite)
7. [Database Layer (PostgreSQL)](#7-database-layer-postgresql)
8. [Authentication & Authorization](#8-authentication--authorization)
9. [Data Flow](#9-data-flow)
10. [Database Schema](#10-database-schema)
11. [Security & Compliance](#11-security--compliance)
12. [Deployment](#12-deployment)

---

## 1. System Overview

The HMS (Hospital Management System) is a full-stack web application:

- **Frontend:** React 18 SPA (Vite + TypeScript)
- **Backend:** FastAPI (Python 3.11+) with SQLAlchemy 2.0 (async)
- **Database:** Supabase PostgreSQL (standard PostgreSQL connection)
- **Authentication:** Custom JWT (python-jose + passlib)
- **Deployment:** Docker on Render (single container serves frontend + API)

| Decision | Choice | Rationale |
|----------|--------|-----------|
| API Framework | FastAPI (Python 3.11+) | Async, auto-docs, Pydantic, enterprise-grade |
| ORM | SQLAlchemy 2.0 (async) | Industry standard, migration tooling, type safety |
| Migrations | Alembic | Tight SQLAlchemy integration, version-controlled |
| Auth | Custom JWT (python-jose + passlib) | No vendor lock-in, full control |
| Database | Supabase PostgreSQL (direct connection) | Managed PostgreSQL, standard connection string |
| Deployment | Docker on Render | Single service, frontend + backend combined |
| Frontend API Client | Custom `fetch`-based client | Lightweight, no SDK dependency |

---

## 2. System Topology

```
┌─────────────────────────────┐
│   React 18 SPA (Vite)       │
│   ├── TanStack Query v5     │
│   ├── TanStack Table v8     │
│   ├── React Router v6       │
│   ├── shadcn/ui + Tailwind  │
│   └── src/api/client.ts     │  ← Custom HTTP client with JWT
└────────────┬────────────────┘
             │ HTTPS + JWT (Authorization: Bearer)
             ▼
┌──────────────────────────────────────────┐
│   FastAPI Application Server             │
│   ├── Auth Routes (/auth/*)              │
│   ├── API Routes (/api/v1/*)             │
│   │   ├── patients, visits, clinical     │
│   │   ├── medications, laboratory        │
│   │   ├── radiology, billing             │
│   │   ├── queue, appointments            │
│   │   ├── infrastructure (hospitals,     │
│   │   │   departments, wards, beds)      │
│   │   ├── users, RBAC, profiles          │
│   │   ├── printers, settings             │
│   │   ├── audit logs, dashboard          │
│   │   └── file uploads (/uploads)        │
│   ├── SQLAlchemy 2.0 Models (async)      │
│   ├── Pydantic V2 Schemas                │
│   ├── Alembic Migrations                 │
│   └── CORS Middleware                    │
└────────────┬─────────────────────────────┘
             │ asyncpg (pool_size=20)
             ▼
┌─────────────────────────────┐
│   PostgreSQL 15              │
│   (Supabase-hosted)          │
│   ├── 31 tables              │
│   ├── Triggers (updated_at)  │
│   ├── Indexes                │
│   └── ENUM types             │
└─────────────────────────────┘
```

---

## 3. Technology Stack

### Frontend
| Category | Technology | Version |
|----------|-----------|---------|
| Build Tool | Vite | 5.x |
| UI Framework | React | 18.x |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 3.x |
| Components | shadcn/ui (Radix) | Latest |
| Data Fetching | TanStack Query | 5.x |
| Data Tables | TanStack Table | 8.x |
| Routing | React Router DOM | 6.x |
| Forms | React Hook Form + Zod | Latest |
| Notifications | Sonner | Latest |
| Icons | Lucide React | Latest |
| API Client | Custom `src/api/client.ts` | — |

### Backend
| Category | Technology | Version |
|----------|-----------|---------|
| Framework | FastAPI | 0.115.6 |
| Server | Uvicorn | 0.34.0 |
| ORM | SQLAlchemy (async) | 2.0.36 |
| DB Driver | asyncpg | 0.30.0 |
| Migrations | Alembic | 1.14.1 |
| Auth — JWT | python-jose[cryptography] | 3.3.0 |
| Auth — Hashing | passlib[bcrypt] | 1.7.4 |
| Validation | Pydantic | 2.10.4 |
| Settings | pydantic-settings | 2.7.1 |
| Rate Limiting | slowapi | 0.1.9 |
| File Handling | aiofiles | 24.1.0 |

---

## 4. Application Modules

| Group | Modules | Tables |
|-------|---------|--------|
| Patient Care | Patients, Visits/ADT, Clinical (Notes, Vitals, Allergies) | patients, visits, clinical_notes, vital_signs, allergies |
| Orders & Diagnostics | Medications (Orders+MAR), Laboratory (Orders, Results, Samples), Radiology (Orders, Reports) | medication_orders, medication_administrations, medication_list, lab_orders, lab_results, lab_samples, test_name_list, radiology_orders, radiology_reports, procedure_list |
| Operations | Billing (Invoices, Payments, Claims), Queue/Tokens, Appointments | invoices, payments, insurance_claims, queue_tokens, appointments |
| Infrastructure | Hospitals, Departments, Wards, Beds | hospitals, departments, wards, beds |
| Administration | Users & RBAC, Labels, Printers, Settings, Audit Logs | users, user_roles, rbac_permissions, profiles, label_templates, printers, print_jobs, application_settings, audit_logs |

---

## 5. Backend Architecture (FastAPI)

### 5.1 Directory Structure
```
backend/
├── requirements.txt
├── alembic.ini
├── seed.py                      # Database seeding
├── migrate_data.py              # Data migration scripts
├── .env                         # Environment variables
├── .env.example                 # Template for env vars
├── alembic/
│   ├── env.py
│   └── versions/
├── app/
│   ├── __init__.py
│   ├── main.py                  # FastAPI app, CORS, router includes, frontend serving
│   ├── config.py                # Pydantic Settings (env vars)
│   ├── database.py              # Async engine, session factory, get_db dependency
│   ├── auth/
│   │   ├── router.py            # /auth/login, /auth/me, /auth/refresh
│   │   ├── service.py           # Password hashing (bcrypt), JWT create/verify
│   │   ├── dependencies.py      # get_current_user, require_role
│   │   └── schemas.py           # LoginRequest, TokenResponse, UserInfo
│   ├── models/                  # SQLAlchemy ORM models (16 files)
│   │   ├── base.py              # Declarative base, TimestampMixin
│   │   ├── user.py, patient.py, visit.py, clinical.py
│   │   ├── medication.py, laboratory.py, radiology.py
│   │   ├── billing.py, queue.py, appointment.py
│   │   ├── infrastructure.py, printer.py
│   │   ├── audit.py, settings.py, profile.py
│   │   └── staff.py
│   ├── schemas/                 # Pydantic V2 request/response models
│   │   ├── common.py
│   │   └── <module>.py
│   ├── routes/                  # FastAPI routers (9 files)
│   │   ├── patients.py
│   │   ├── visits.py
│   │   ├── clinical.py
│   │   ├── medications.py
│   │   ├── laboratory.py
│   │   ├── radiology.py
│   │   ├── billing.py
│   │   └── general.py          # Queue, appointments, infra, users, RBAC,
│   │                            # profiles, printers, settings, audit, dashboard
│   └── middleware/
└── uploads/                     # Local file storage for avatars
```

### 5.2 API Routes
| Router File | Endpoints | Prefix |
|-------------|-----------|--------|
| auth/router.py | login, me, refresh | /auth |
| routes/patients.py | CRUD | /api/v1/patients |
| routes/visits.py | CRUD + patient-specific | /api/v1/visits |
| routes/clinical.py | Notes, Vitals, Allergies CRUD | /api/v1/clinical-notes, /vitals, /allergies |
| routes/medications.py | Orders, Admin CRUD | /api/v1/medication-orders |
| routes/laboratory.py | Orders, Results, Samples CRUD | /api/v1/lab-orders |
| routes/radiology.py | Orders, Reports CRUD | /api/v1/radiology-orders |
| routes/billing.py | Invoices, Payments, Claims CRUD | /api/v1/invoices |
| routes/general.py | Queue, Appointments, Infrastructure, Users, RBAC, Profile, Printers, Settings, Audit, Dashboard | /api/v1/* |

### 5.3 Database Connection
```python
engine = create_async_engine(
    settings.DATABASE_URL,          # postgresql+asyncpg://...supabase.co:5432/postgres
    echo=settings.DEBUG,
    pool_size=20,
    max_overflow=10,
    pool_pre_ping=True,
    pool_recycle=300,
)
```

---

## 6. Frontend Architecture (React + Vite)

### 6.1 Directory Structure
```
src/
├── api/                         # API client layer
│   ├── client.ts                # Base HTTP client with JWT injection + auto-refresh
│   ├── auth.ts                  # Auth API (login, logout, refresh, me)
│   ├── modules.ts               # Per-module API functions (patients, visits, etc.)
│   └── index.ts                 # Re-exports
├── hooks/                       # TanStack Query hooks (25 files)
│   ├── useAuth.ts               # Auth state management
│   ├── usePatients.ts
│   ├── useVisits.ts
│   └── ...
├── components/                  # UI components (57 files)
│   ├── auth/ProtectedRoute.tsx
│   ├── layout/
│   └── <module>/
├── pages/                       # Route pages (23 files)
├── services/                    # Business logic helpers (4 files)
├── types/                       # TypeScript type definitions (2 files)
├── utils/                       # Utility functions (2 files)
├── lib/                         # Shared library config
├── App.tsx                      # Root component with routing
└── main.tsx                     # Entry point
```

### 6.2 API Client
All frontend communication goes through `src/api/client.ts`:

```typescript
const API_URL = import.meta.env.VITE_API_URL || "";

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
    let token = getAccessToken();    // from localStorage("hms_access_token")
    // adds Authorization: Bearer header
    // auto-refreshes on 401 via POST /auth/refresh
    // redirects to /auth on session expiry
}

export const api = {
    get:    <T>(path: string) => apiRequest<T>(path),
    post:   <T>(path: string, body?: unknown) => ...,
    put:    <T>(path: string, body?: unknown) => ...,
    patch:  <T>(path: string, body?: unknown) => ...,
    delete: <T>(path: string) => ...,
    upload: <T>(path: string, file: File) => ...,
};
```

### 6.3 Hook Pattern
```typescript
export const usePatients = () => {
  return useQuery({
    queryKey: ["patients"],
    queryFn: () => api.get("/api/v1/patients"),
  });
};

export const useCreatePatient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.post("/api/v1/patients", data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["patients"] }),
  });
};
```

---

## 7. Database Layer (PostgreSQL)

### 7.1 Connection
Standard PostgreSQL connection via `asyncpg`:

```
DATABASE_URL=postgresql+asyncpg://<user>:<pass>@db.<project>.supabase.co:5432/postgres
```

Supabase is used purely as a managed PostgreSQL host. The connection is a standard PostgreSQL wire protocol — portable to any PostgreSQL provider by changing the connection string.

### 7.2 Custom Types
```sql
CREATE TYPE public.app_role AS ENUM (
  'super_admin', 'admin', 'doctor', 'nurse',
  'lab_technician', 'radiologist', 'pharmacist',
  'billing', 'receptionist'
);
```

### 7.3 Custom Functions
```sql
-- Auto-update updated_at timestamp
public.update_updated_at_column() RETURNS TRIGGER

-- Check if user has role
public.has_role(_user_id UUID, _role app_role) RETURNS BOOLEAN
```

---

## 8. Authentication & Authorization

### 8.1 Auth Stack
| Component | Implementation |
|-----------|---------------|
| Password storage | bcrypt via passlib |
| Token creation | python-jose (HS256) |
| Access token lifetime | 60 minutes |
| Refresh token lifetime | 7 days |
| Token storage (frontend) | localStorage (`hms_access_token`, `hms_refresh_token`) |
| Auto-refresh | `src/api/client.ts` retries on 401 |
| Session check | `useAuth()` hook + `ProtectedRoute` component |

### 8.2 Auth Endpoints
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/auth/login` | POST | Email + password → access_token + refresh_token |
| `/auth/me` | GET | Returns current user info from JWT |
| `/auth/refresh` | POST | Refresh token → new access_token + refresh_token |

### 8.3 RBAC
Roles defined as PostgreSQL ENUM (`app_role`):
```
super_admin, admin, doctor, nurse, lab_technician,
radiologist, pharmacist, billing, receptionist
```

Role enforcement at the FastAPI application layer via `get_current_user` and `require_role` dependencies.

---

## 9. Data Flow

### 9.1 Authentication
```
1. User navigates to /auth
2. Enters email + password
3. Frontend calls POST /auth/login via src/api/auth.ts
4. FastAPI verifies password hash (bcrypt)
5. FastAPI issues JWT (access_token + refresh_token)
6. Frontend stores tokens in localStorage
7. useAuth() hook exposes session, user, isLoading
8. ProtectedRoute checks session on every route change
9. On 401, client.ts auto-refreshes via POST /auth/refresh
```

### 9.2 Data Fetch (e.g. "load patients")
```
1. React component mounts
2. usePatients() → useQuery("patients", queryFn)
3. queryFn: api.get("/api/v1/patients")
4. client.ts adds Authorization: Bearer <JWT>
5. HTTPS GET → FastAPI /api/v1/patients
6. FastAPI route handler executes
7. SQLAlchemy query → asyncpg → PostgreSQL
8. Rows returned → Pydantic serialization → JSON response
9. TanStack Query caches response
10. React renders table
```

### 9.3 Mutation (e.g. "create patient")
```
1. User fills dialog form → submit
2. useCreatePatient().mutate(data)
3. api.post("/api/v1/patients", data)
4. FastAPI validates with Pydantic schema
5. SQLAlchemy INSERT → asyncpg → PostgreSQL
6. Trigger: updated_at fires
7. Response with created row
8. onSuccess: queryClient.invalidateQueries(["patients"])
9. Cache refetched → UI auto-updates
10. toast.success("Patient registered successfully")
```

---

## 10. Database Schema

### 10.1 Complete Table List (31 tables)
| # | Table | PK Type | FK Dependencies | Triggers | Indexes |
|---|-------|---------|-----------------|----------|---------|
| 1 | departments | UUID | — | updated_at | — |
| 2 | patients | UUID | — | updated_at | mrn, status |
| 3 | visits | UUID | patients(id) CASCADE | updated_at | patient_id, status, visit_date |
| 4 | clinical_notes | UUID | visits(id) CASCADE | updated_at | visit_id |
| 5 | vital_signs | UUID | visits(id) CASCADE | — | visit_id |
| 6 | allergies | UUID | patients(id) CASCADE | updated_at | patient_id |
| 7 | medication_orders | UUID | patients(id), visits(id) CASCADE | updated_at | patient_id |
| 8 | medication_administrations | UUID | medication_orders(id) CASCADE | — | — |
| 9 | lab_orders | UUID | patients(id), visits(id) CASCADE | updated_at | patient_id |
| 10 | lab_results | UUID | lab_orders(id) CASCADE | — | — |
| 11 | lab_samples | UUID | lab_orders(id) CASCADE | updated_at | — |
| 12 | radiology_orders | UUID | patients(id), visits(id) CASCADE | updated_at | patient_id |
| 13 | radiology_reports | UUID | radiology_orders(id) CASCADE | updated_at | — |
| 14 | invoices | UUID | patients(id), visits(id) CASCADE | updated_at | patient_id |
| 15 | payments | UUID | invoices(id) CASCADE | — | — |
| 16 | insurance_claims | UUID | invoices(id) CASCADE | updated_at | — |
| 17 | queue_tokens | UUID | — | updated_at | status |
| 18 | appointments | UUID | patients(id) SET NULL | updated_at | appointment_date |
| 19 | staff | UUID | — | updated_at | — |
| 20 | user_roles | UUID | — | — | — |
| 21 | rbac_permissions | UUID | — | — | — |
| 22 | printers | UUID | — | updated_at | — |
| 23 | label_templates | UUID | — | updated_at | — |
| 24 | print_jobs | UUID | printers(id) SET NULL | — | — |
| 25 | application_settings | UUID | — | updated_at | — |
| 26 | audit_logs | UUID | — | — | timestamp DESC, action |
| 27 | profiles | UUID | — | updated_at | — |
| 28 | users | UUID | — | — | — |
| 29 | hospitals | UUID | — | — | — |
| 30 | wards | UUID | — | — | — |
| 31 | beds | UUID | — | — | — |

---

## 11. Security & Compliance

### 11.1 Security Controls
| Control | Implementation |
|---------|---------------|
| Password storage | bcrypt via passlib |
| JWT signing | HS256 with configurable secret |
| Token expiry | 60min access, 7-day refresh |
| CORS | Whitelisted origins only |
| SQL injection | SQLAlchemy parameterized queries |
| Rate limiting | slowapi middleware |
| HTTPS | TLS via Render |
| Audit trail | Audit log routes + database triggers |

### 11.2 Compliance (HIPAA-Style)
| Requirement | Implementation |
|------------|---------------|
| Access control | RBAC via JWT claims + FastAPI dependencies |
| Audit trail | Writes logged with user, action, timestamp |
| Encryption in transit | TLS via Render |
| Session management | Short-lived tokens, refresh rotation |
| Minimum necessary | Pydantic response models filter fields |

---

## 12. Deployment

### 12.1 Architecture
| Component | Platform |
|-----------|----------|
| React Frontend + FastAPI Backend | Render (Docker) |
| PostgreSQL Database | Supabase PostgreSQL |

### 12.2 Docker Build
Multi-stage Docker build:

```
Stage 1 (Node 20):
  → npm install + npm run build → /app/dist

Stage 2 (Python 3.11-slim):
  → pip install requirements.txt
  → Copy backend + built frontend
  → uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

FastAPI serves frontend static files (`/assets/*`) and returns `index.html` for all non-API routes (SPA routing).

### 12.3 Environment Variables

**Backend:**
```
DATABASE_URL=postgresql+asyncpg://<user>:<pass>@db.<project>.supabase.co:5432/postgres
JWT_SECRET_KEY=<secure-random-key>
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7
CORS_ORIGINS=["https://<app>.onrender.com"]
DEBUG=false
```

**Frontend:**
```
VITE_API_URL=http://localhost:8000
```

### 12.4 Local Development
```bash
# Terminal 1: Frontend (Vite dev server)
cd hms-react-poc
npm run dev                      # http://localhost:5173

# Terminal 2: Backend (FastAPI)
cd hms-react-poc/backend
source venv/bin/activate
uvicorn app.main:app --reload    # http://localhost:8000
```

---

*End of Document*
