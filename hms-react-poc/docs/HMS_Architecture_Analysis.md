# HMS Backend Architecture — Analysis & Migration Plan
> Generated: 2026-02-15 | Version: 1.0 | Status: Approved for Implementation

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Current Architecture](#2-current-architecture)
3. [Supabase Dependency Map](#3-supabase-dependency-map)
4. [Current Data Flow](#4-current-data-flow)
5. [Database Schema Inventory](#5-database-schema-inventory)
6. [Proposed Architecture](#6-proposed-architecture)
7. [RLS Handling Strategy](#7-rls-handling-strategy)
8. [Migration Phases](#8-migration-phases)
9. [Frontend Refactoring Plan](#9-frontend-refactoring-plan)
10. [Risk & Compliance](#10-risk--compliance)
11. [Deployment Strategy](#11-deployment-strategy)

---

## 1. Executive Summary

### Objective
Refactor the HMS web application backend from Supabase BaaS (PostgREST + GoTrue Auth)
to a custom **FastAPI + SQLAlchemy + Alembic** stack while:
- Maintaining the existing React frontend (minimal UI changes)
- Keeping Supabase PostgreSQL for POC/testing
- Enabling seamless migration to self-hosted PostgreSQL later
- Upholding compliance, security, auditability, and maintainability

### Key Decisions
| Decision | Choice | Rationale |
|----------|--------|-----------|
| API Framework | FastAPI (Python 3.11+) | Async, auto-docs, Pydantic, enterprise-grade |
| ORM | SQLAlchemy 2.0 (async) | Industry standard, migration tooling, type safety |
| Migrations | Alembic | Tight SQLAlchemy integration, version-controlled |
| Auth | Custom JWT (python-jose + passlib) | No vendor lock-in, full control |
| RLS Approach | SET LOCAL + current_setting() | Transaction-scoped, pool-safe, portable |
| Deployment (POC) | Vercel (frontend) + separate backend | Standard separation of concerns |

---

## 2. Current Architecture

### 2.1 System Topology
```
┌─────────────────────────────┐
│   React 18 SPA (Vite)       │
│   ├── TanStack Query v5     │
│   ├── TanStack Table v8     │
│   ├── React Router v6       │
│   ├── shadcn/ui + Tailwind  │
│   └── @supabase/supabase-js │
└────────────┬────────────────┘
             │ HTTPS + JWT (Authorization: Bearer)
             ▼
┌─────────────────────────────┐
│   Supabase Cloud            │
│   ├── PostgREST (REST API)  │  ← Auto-generated from schema
│   ├── GoTrue (Auth)         │  ← JWT issuance, OAuth, sessions
│   ├── Storage               │  ← Avatar uploads (1 bucket)
│   └── RLS Policies          │  ← Row-level security at DB layer
└────────────┬────────────────┘
             │ Internal SQL connection
             ▼
┌─────────────────────────────┐
│   PostgreSQL 15             │
│   (Supabase-managed)        │
│   ├── 25+ tables            │
│   ├── 16 migrations         │
│   ├── RLS on all tables     │
│   ├── Triggers (updated_at) │
│   ├── Indexes               │
│   └── ENUM types            │
└─────────────────────────────┘
```

### 2.2 Frontend Technology Stack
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
| Supabase Client | @supabase/supabase-js | ^2.95.3 |

### 2.3 Application Modules (18 modules)
| Group | Modules | Tables |
|-------|---------|--------|
| Patient Care | Patients, Visits/ADT, Clinical (Notes, Vitals, Allergies) | patients, visits, clinical_notes, vital_signs, allergies |
| Orders & Diagnostics | Medications (Orders+MAR), Laboratory (Orders, Results, Samples), Radiology (Orders, Reports) | medication_orders, medication_administrations, medication_list, lab_orders, lab_results, lab_samples, test_name_list, radiology_orders, radiology_reports, procedure_list |
| Operations | Billing (Invoices, Payments, Claims), Queue/Tokens, Appointments | invoices, payments, insurance_claims, queue_tokens, appointments |
| Infrastructure | Hospitals, Departments, Wards, Beds | hospitals, departments, wards, beds |
| Administration | Users & RBAC, Labels, Printers, Settings, Audit Logs | users, user_roles, rbac_permissions, profiles, label_templates, printers, print_jobs, application_settings, audit_logs |

---

## 3. Supabase Dependency Map

### 3.1 Service Usage Summary
| Supabase Service | Used? | File Count | Replacement |
|-----------------|-------|------------|-------------|
| Supabase Auth (GoTrue) | ✅ Yes | 4 files | FastAPI JWT Auth |
| PostgREST (REST API) | ✅ Yes | 27 files | FastAPI Routes |
| Supabase Storage | ✅ Yes | 1 file | FastAPI file upload endpoint |
| Supabase RPC | ❌ No | 0 files | N/A |
| Edge Functions | ❌ No | 0 files | N/A |
| Realtime | ❌ No | 0 files | N/A |

### 3.2 Auth Dependencies (4 files)
| File | Supabase Auth APIs |
|------|-------------------|
| src/hooks/useAuth.ts | getSession(), onAuthStateChange(), signInWithPassword(), signOut() |
| src/pages/auth/AuthPage.tsx | signInWithOAuth() [Google/Okta] |
| src/components/auth/ProtectedRoute.tsx | Consumes useAuth() for session check |
| src/components/layout/TopNavigationBar.tsx | Consumes useAuth() for user info, signOut() |

### 3.3 Database Access Dependencies (27 files)
**Hooks (21 files):**
- usePatients.ts — patients table (CRUD)
- useVisits.ts — visits table (CRUD + patient-specific)
- useBilling.ts — invoices, payments, insurance_claims (CRUD)
- useClinical.ts — clinical_notes, vital_signs, allergies (CRUD + patient-specific)
- useLaboratory.ts — lab_orders, lab_results, lab_samples, test_name_list (CRUD)
- useMedications.ts — medication_orders, medication_administrations, medication_list (CRUD)
- useRadiology.ts — radiology_orders, radiology_reports, procedure_list (CRUD)
- useQueue.ts — queue_tokens (CRUD)
- useAppointments.ts — appointments, departments, wards lookup (CRUD)
- useDashboard.ts — aggregate counts from patients, visits, queue, lab_orders, invoices, audit_logs
- useAuditLogs.ts — audit_logs (read + create)
- useSettings.ts — application_settings (read + upsert)
- useSettingsBackfill.ts — application_settings (backfill defaults)
- useProfile.ts — profiles (CRUD + storage upload)
- useUsersTable.ts — users, rbac_permissions (CRUD)
- useUserResolver.ts — users (read for ID-to-name mapping)
- useNumberGenerator.ts — application_settings (read for MRN/barcode config)
- usePrinters.ts — printers, print_jobs, label_templates (CRUD)
- useLabels.ts — label_templates (CRUD + seed)
- hooks/users/useUsers.ts — delegates to userService

**Services (2 files):**
- services/users/userService.ts — users, user_permissions, project_members (complex CRUD)
- services/users/userSettingsService.ts — localStorage only (no DB)

**Components with direct DB access (8 files):**
- components/beds/BedsModule.tsx
- components/wards/WardsModule.tsx
- components/departments/DepartmentsModule.tsx
- components/hospitals/HospitalsModule.tsx (implied)
- components/master-data/MasterDataModule.tsx
- components/users/UsersModule.tsx
- components/users/UserDetailsTab.tsx
- components/users/PermissionsTab.tsx
- components/layout/TopNavigationBar.tsx

### 3.4 Storage Dependency (1 file)
| File | Storage Operations |
|------|-------------------|
| src/hooks/useProfile.ts | supabase.storage.from("avatars").upload(), .getPublicUrl() |

### 3.5 auth.users FK Dependency (1 table)
| Table | Column | Reference | Impact |
|-------|--------|-----------|--------|
| profiles | user_id | auth.users(id) ON DELETE CASCADE | Must migrate FK to new users table |

### 3.6 Database Trigger: Auto-create profile
```sql
-- Trigger on auth.users INSERT → creates profiles row
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```
This trigger must be replaced with FastAPI service logic.

### 3.7 Environment Variables (Current)
| Variable | Purpose |
|----------|---------|
| VITE_SUPABASE_PROJECT_ID | Supabase project identifier |
| VITE_SUPABASE_PUBLISHABLE_KEY | Supabase anon/publishable key |
| VITE_SUPABASE_URL | https://<project>.supabase.co |

**New variables needed:**
| Variable | Purpose |
|----------|---------|
| VITE_API_URL | FastAPI backend URL |
| DATABASE_URL | PostgreSQL connection string |
| JWT_SECRET_KEY | HMAC signing key for JWTs |
| JWT_ALGORITHM | HS256 or RS256 |
| JWT_ACCESS_TOKEN_EXPIRE_MINUTES | Token lifetime |

---

## 4. Current Data Flow

### 4.1 Authentication Flow
```
1. User navigates to /auth
2. Enters email + password (or clicks "Sign in with Okta/Google")
3. supabase.auth.signInWithPassword() or signInWithOAuth()
4. GoTrue validates → issues JWT (access_token + refresh_token)
5. supabase-js stores tokens in localStorage
6. useAuth() hook exposes session, user, isLoading
7. ProtectedRoute checks session on every route change
8. supabase-js auto-refreshes token before expiry
```

### 4.2 Data Fetch Flow (e.g. "load patients")
```
1. React component mounts
2. usePatients() → useQuery("patients", queryFn)
3. queryFn: supabase.from("patients").select("*").order("created_at", { ascending: false })
4. supabase-js adds Authorization: Bearer <JWT>
5. HTTPS GET to https://<project>.supabase.co/rest/v1/patients
6. PostgREST extracts JWT, sets role=authenticated
7. PostgreSQL evaluates RLS: FOR SELECT TO authenticated USING (true) → allows all rows
8. Rows returned → supabase-js deserializes
9. TanStack Query caches response
10. React renders table
```

### 4.3 Mutation Flow (e.g. "create patient")
```
1. User fills dialog form → submit
2. useCreatePatient().mutate(data)
3. supabase.from("patients").insert([data]).select().single()
4. PostgREST → RLS check → DB INSERT
5. Trigger: update_patients_updated_at fires (sets updated_at = now())
6. Response with created row
7. onSuccess: queryClient.invalidateQueries({ queryKey: ["patients"] })
8. Stale "patients" cache refetched → UI auto-updates
9. toast.success("Patient registered successfully")
```

---

## 5. Database Schema Inventory

### 5.1 Complete Table List (25 tables)
| # | Table | PK Type | FK Dependencies | RLS | Triggers | Indexes |
|---|-------|---------|-----------------|-----|----------|---------|
| 1 | departments | UUID | — | ✅ | updated_at | — |
| 2 | patients | UUID | — | ✅ | updated_at | mrn, status |
| 3 | visits | UUID | patients(id) CASCADE | ✅ | updated_at | patient_id, status, visit_date |
| 4 | clinical_notes | UUID | visits(id) CASCADE | ✅ | updated_at | visit_id |
| 5 | vital_signs | UUID | visits(id) CASCADE | ✅ | — | visit_id |
| 6 | allergies | UUID | patients(id) CASCADE | ✅ | updated_at | patient_id |
| 7 | medication_orders | UUID | patients(id), visits(id) CASCADE | ✅ | updated_at | patient_id |
| 8 | medication_administrations | UUID | medication_orders(id) CASCADE | ✅ | — | — |
| 9 | lab_orders | UUID | patients(id), visits(id) CASCADE | ✅ | updated_at | patient_id |
| 10 | lab_results | UUID | lab_orders(id) CASCADE | ✅ | — | — |
| 11 | lab_samples | UUID | lab_orders(id) CASCADE | ✅ | updated_at | — |
| 12 | radiology_orders | UUID | patients(id), visits(id) CASCADE | ✅ | updated_at | patient_id |
| 13 | radiology_reports | UUID | radiology_orders(id) CASCADE | ✅ | updated_at | — |
| 14 | invoices | UUID | patients(id), visits(id) CASCADE | ✅ | updated_at | patient_id |
| 15 | payments | UUID | invoices(id) CASCADE | ✅ | — | — |
| 16 | insurance_claims | UUID | invoices(id) CASCADE | ✅ | updated_at | — |
| 17 | queue_tokens | UUID | — | ✅ | updated_at | status |
| 18 | appointments | UUID | patients(id) SET NULL | ✅ | updated_at | appointment_date |
| 19 | staff | UUID | — | ✅ | updated_at | — |
| 20 | user_roles | UUID | — (user_id UUID, not FK) | ✅ | — | — |
| 21 | rbac_permissions | UUID | — | ✅ | — | — |
| 22 | printers | UUID | — | ✅ | updated_at | — |
| 23 | label_templates | UUID | — | ✅ | updated_at | — |
| 24 | print_jobs | UUID | printers(id) SET NULL | ✅ | — | — |
| 25 | application_settings | UUID | — | ✅ | updated_at | — |
| 26 | audit_logs | UUID | — | ✅ | — | timestamp DESC, action |
| 27 | profiles | UUID | auth.users(id) CASCADE | ✅ | updated_at | — |
| 28 | users | UUID | — | ✅ | — | — |
| 29 | hospitals | UUID | — | ✅ | — | — |
| 30 | wards | UUID | — | ✅ | — | — |
| 31 | beds | UUID | — | ✅ | — | — |

### 5.2 Custom Types
```sql
CREATE TYPE public.app_role AS ENUM (
  'super_admin', 'admin', 'doctor', 'nurse',
  'lab_technician', 'radiologist', 'pharmacist',
  'billing', 'receptionist'
);
```

### 5.3 Custom Functions
```sql
-- Check if user has role
public.has_role(_user_id UUID, _role app_role) RETURNS BOOLEAN

-- Auto-update updated_at timestamp
public.update_updated_at_column() RETURNS TRIGGER

-- Auto-create profile on auth signup
public.handle_new_user() RETURNS TRIGGER
```

### 5.4 RLS Policy Pattern (Uniform)
All tables follow the same permissive pattern:
```sql
FOR SELECT TO authenticated USING (true)      -- All authenticated users can read
FOR INSERT TO authenticated WITH CHECK (true)  -- All authenticated users can insert
FOR UPDATE TO authenticated USING (true)       -- All authenticated users can update
-- Some tables also have DELETE policies
```

**Exception:** profiles table has auth.uid() = user_id policies (but overridden by "temporary public access" policies).

---

## 6. Proposed Architecture

### 6.1 Target System Topology
```
┌─────────────────────────────┐
│   React 18 SPA (Vite)       │
│   ├── TanStack Query v5     │  ← UNCHANGED
│   ├── src/api/client.ts     │  ← NEW: HTTP client with JWT
│   ├── src/api/<module>.ts   │  ← NEW: API functions per module
│   └── Updated hooks         │  ← MODIFIED: call API instead of Supabase
└────────────┬────────────────┘
             │ HTTPS + JWT (Authorization: Bearer)
             ▼
┌──────────────────────────────────────────┐
│   FastAPI Application Server             │
│   ├── Auth Routes (/auth/*)              │  ← Replaces GoTrue
│   ├── RBAC Middleware                    │  ← Role/permission enforcement
│   ├── Module Routes (/api/v1/*)          │  ← Replaces PostgREST
│   ├── Pydantic Schemas                   │  ← Request/response validation
│   ├── Service Layer                      │  ← Business logic + audit
│   ├── SQLAlchemy 2.0 Models              │  ← ORM layer
│   ├── Alembic Migrations                 │  ← Schema version control
│   ├── File Upload Endpoint               │  ← Replaces Supabase Storage
│   └── SET LOCAL RLS Middleware           │  ← User context for PostgreSQL RLS
└────────────┬─────────────────────────────┘
             │ asyncpg (connection pool)
             ▼
┌─────────────────────────────┐
│   PostgreSQL 15             │
│   (Supabase NOW →           │
│    Self-Hosted LATER)       │
│   ├── Same schema           │
│   ├── Updated RLS policies  │  ← Uses current_setting() instead of auth.uid()
│   ├── Triggers (unchanged)  │
│   └── New audit triggers    │  ← Auto-populate created_by/modified_by
└─────────────────────────────┘
```

### 6.2 Backend Directory Structure
```
backend/
├── requirements.txt
├── alembic.ini
├── alembic/
│   ├── env.py
│   └── versions/
├── app/
│   ├── __init__.py
│   ├── main.py                  # FastAPI app, CORS, middleware, router includes
│   ├── config.py                # Pydantic Settings (env vars)
│   ├── database.py              # Async engine, session factory, get_db
│   ├── auth/
│   │   ├── router.py            # /auth/login, /auth/me, /auth/refresh
│   │   ├── service.py           # Password hashing, JWT create/verify
│   │   ├── dependencies.py      # get_current_user, require_role
│   │   └── schemas.py           # LoginRequest, TokenResponse, UserInfo
│   ├── models/                  # SQLAlchemy ORM models
│   │   ├── base.py              # Declarative base, TimestampMixin, AuditMixin
│   │   ├── user.py              # User, UserRole, RBACPermission
│   │   ├── patient.py
│   │   ├── visit.py
│   │   ├── clinical.py          # ClinicalNote, VitalSign, Allergy
│   │   ├── medication.py        # MedicationOrder, MedicationAdministration, MedicationList
│   │   ├── laboratory.py        # LabOrder, LabResult, LabSample, TestNameList
│   │   ├── radiology.py         # RadiologyOrder, RadiologyReport, ProcedureList
│   │   ├── billing.py           # Invoice, Payment, InsuranceClaim
│   │   ├── queue.py             # QueueToken
│   │   ├── appointment.py
│   │   ├── infrastructure.py    # Hospital, Department, Ward, Bed
│   │   ├── printer.py           # Printer, LabelTemplate, PrintJob
│   │   ├── audit.py             # AuditLog
│   │   ├── settings.py          # ApplicationSetting
│   │   └── profile.py
│   ├── schemas/                 # Pydantic V2 request/response models
│   │   ├── common.py            # Pagination, sorting, filters
│   │   └── <module>.py          # One file per domain module
│   ├── routes/                  # FastAPI routers
│   │   └── <module>.py          # One file per domain module
│   ├── services/                # Business logic
│   │   ├── base.py              # Generic CRUD service
│   │   └── <module>_service.py
│   └── middleware/
│       ├── rls.py               # SET LOCAL for RLS
│       └── audit.py             # Request-level audit logging
└── tests/
```

### 6.3 Frontend Changes
```
src/
├── api/                         # NEW: API client layer
│   ├── client.ts                # Base HTTP client with JWT injection
│   ├── auth.ts                  # Auth API (login, logout, refresh, me)
│   ├── patients.ts              # Patients CRUD
│   ├── visits.ts
│   ├── clinical.ts
│   ├── medications.ts
│   ├── laboratory.ts
│   ├── radiology.ts
│   ├── billing.ts
│   ├── queue.ts
│   ├── appointments.ts
│   ├── infrastructure.ts
│   ├── printers.ts
│   ├── audit.ts
│   ├── settings.ts
│   ├── profile.ts
│   ├── users.ts
│   └── dashboard.ts
├── hooks/
│   ├── useAuth.ts               # MODIFIED: Uses api/auth.ts instead of supabase.auth
│   ├── usePatients.ts           # MODIFIED: Uses api/patients.ts
│   └── ... (all hooks updated)
├── components/auth/
│   └── ProtectedRoute.tsx       # MODIFIED: Uses new useAuth
└── integrations/supabase/       # REMOVED after migration
```

---

## 7. RLS Handling Strategy

### 7.1 Approach: SET LOCAL + current_setting()
```
FastAPI receives request → JWT middleware extracts user_id, role →
DB session opens →
  SET LOCAL app.current_user_id = '<uuid>';
  SET LOCAL app.current_user_role = '<role>';
→ All queries in this transaction respect RLS →
→ Commit or rollback (SET LOCAL auto-reverts)
```

### 7.2 Why SET LOCAL
| Property | SET LOCAL | SET SESSION | PostgREST |
|----------|-----------|-------------|-----------|
| Transaction-scoped | ✅ Auto-reverts | ❌ Persists | N/A |
| Connection pool safe | ✅ Yes | ❌ Dangerous | ✅ Yes |
| Self-hosted portable | ✅ Standard SQL | ✅ Standard SQL | ❌ Vendor-specific |
| App-level roles | ✅ Full flexibility | ✅ Full flexibility | ❌ PG roles only |

### 7.3 Updated RLS Policies (Example)
```sql
-- Before (Supabase):
CREATE POLICY "Patients readable by authenticated"
  ON public.patients FOR SELECT TO authenticated USING (true);

-- After (FastAPI + SET LOCAL):
CREATE POLICY "Patients readable by authenticated"
  ON public.patients FOR SELECT
  USING (current_setting('app.current_user_id', true) IS NOT NULL);
```

### 7.4 Automatic Audit Columns
```sql
CREATE OR REPLACE FUNCTION public.set_audit_user()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_by = current_setting('app.current_user_id', true);
  END IF;
  NEW.modified_by = current_setting('app.current_user_id', true);
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

## 8. Migration Phases

### Phase 1: Foundation (Week 1-2)
- [x] Set up FastAPI project structure
- [x] Create SQLAlchemy models (25+ tables)
- [x] Configure Alembic baseline
- [x] Create database.py (async engine → Supabase PG)
- [x] Create config.py with environment variables
- [x] Add CORS middleware

### Phase 2: Authentication (Week 2-3)
- [x] Implement password hashing (bcrypt)
- [x] Implement JWT creation/validation
- [x] Create auth routes (login, me, refresh)
- [x] Create get_current_user dependency
- [x] Create require_role dependency
- [x] Update frontend useAuth hook
- [x] Update ProtectedRoute component

### Phase 3: API Routes (Week 3-5)
- [x] Generic CRUD service (base.py)
- [x] Patient routes  (GET, POST, PUT, DELETE)
- [x] Visit routes    (GET, POST, PUT, DELETE + patient-specific)
- [x] Clinical routes (Notes, Vitals, Allergies CRUD)
- [x] Medication routes (Orders, Admin, MedList CRUD)
- [x] Laboratory routes (Orders, Results, Samples, TestList CRUD)
- [x] Radiology routes (Orders, Reports, ProcedureList CRUD)
- [x] Billing routes (Invoices, Payments, Claims CRUD)
- [x] Queue routes
- [x] Appointment routes
- [x] Infrastructure routes (Hospitals, Departments, Wards, Beds)
- [x] User & RBAC routes
- [x] Profile routes (+ avatar upload)
- [x] Printer & Label routes
- [x] Settings routes
- [x] Audit log routes
- [x] Dashboard aggregate routes

### Phase 4: Frontend Migration (Week 5-6)
- [x] Create src/api/client.ts (HTTP client with JWT)
- [x] Create per-module API functions
- [x] Update all hooks to use API client
- [x] Remove @supabase/supabase-js dependency
- [x] Update environment variables

### Phase 5: RLS & Security (Week 6-7)
- [ ] Add SET LOCAL middleware
- [ ] Update RLS policies
- [ ] Add automatic audit triggers
- [ ] Integration testing
- [ ] Security review

### Phase 6: Self-Hosted Preparation (Week 7-8)
- [ ] Remove auth.users FK dependency
- [ ] Docker Compose for PostgreSQL
- [ ] Data migration scripts
- [ ] DNS/connection string swap

---

## 9. Frontend Refactoring Plan

### 9.1 API Client Pattern
```typescript
// src/api/client.ts
const API_URL = import.meta.env.VITE_API_URL;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem("access_token");
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
```

### 9.2 Hook Migration Pattern
```typescript
// BEFORE (Supabase)
export const usePatients = () => {
  return useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const { data, error } = await supabase.from("patients").select("*");
      if (error) throw error;
      return data;
    },
  });
};

// AFTER (FastAPI)
export const usePatients = () => {
  return useQuery({
    queryKey: ["patients"],
    queryFn: () => patientsApi.list(),
  });
};
```

### 9.3 Auth Hook Migration
```typescript
// BEFORE: supabase.auth.signInWithPassword()
// AFTER: authApi.login(email, password) → stores JWT in localStorage
```

---

## 10. Risk & Compliance

### 10.1 Risk Matrix
| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| Data loss during auth migration | Medium | Critical | Export users first, test on staging |
| JWT incompatibility | Low | High | Match token structure, test e2e |
| RLS security regression | Medium | Critical | Integration tests, security audit |
| Frontend breakage during API swap | High | Medium | Feature flags, module-by-module |
| Performance degradation | Low | Medium | Async SQLAlchemy, connection pooling |

### 10.2 Security Controls
| Control | Implementation |
|---------|---------------|
| Password storage | bcrypt via passlib (never plaintext) |
| JWT signing | HS256 with secret rotation |
| Token expiry | 30min access, 7-day refresh |
| CORS | Whitelist frontend origin only |
| SQL injection | SQLAlchemy parameterization |
| Rate limiting | slowapi middleware |
| HTTPS | TLS at reverse proxy |
| Audit trail | Automatic middleware + DB triggers |

### 10.3 Compliance (HIPAA-Style)
| Requirement | Implementation |
|------------|---------------|
| Access control | RBAC via JWT + RLS policies |
| Audit trail | Every write logged with user, action, timestamp, IP |
| Encryption at rest | PostgreSQL pgcrypto for sensitive fields |
| Encryption in transit | TLS 1.3 everywhere |
| Session management | Short-lived tokens, rotation, blacklisting |
| Minimum necessary | Pydantic response models filter fields by role |

---

## 11. Deployment Strategy

### 11.1 POC Deployment (Vercel)
| Component | Platform | Notes |
|-----------|----------|-------|
| React Frontend | Vercel | Standard Vite deployment |
| FastAPI Backend | Railway / Render / Fly.io | Separate backend service |
| PostgreSQL | Supabase (existing) | Keep for POC |

### 11.2 Environment Variables
**Frontend (.env):**
```
VITE_API_URL=https://hms-api.railway.app
```

**Backend (.env):**
```
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/postgres
JWT_SECRET_KEY=<secure-random-key>
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30
CORS_ORIGINS=https://hms-poc.vercel.app
```

---

*End of Document*
