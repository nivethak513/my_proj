# MASTER REBUILD PROMPT — HMS (React + FastAPI)

Use this as the **single source prompt** to recreate the full application from scratch.

You are a senior full-stack architect. Build a production-grade Hospital Management System matching the architecture below.

## 1. 📌 Project Overview
Build a full-stack Hospital Management System (HMS) with a React SPA frontend and FastAPI backend. The system supports end-to-end hospital workflows:

- Patient registration and MRN/barcode generation
- Visit lifecycle (ADT: admit/transfer/discharge semantics)
- Clinical documentation (notes, vitals, allergies)
- Medication orders + MAR
- Laboratory orders/results/samples + test name master list
- Radiology orders/reports + procedure master list
- Billing invoices/payments/insurance claims
- Queue/token operations
- Appointments and slot blocking
- Infrastructure master data (hospital, department, ward, bed)
- User/profile management and RBAC permissions editing UI
- Label template designer + printer + print jobs + print server config
- Application settings, audit logs, dashboard analytics, profile page

Primary users:

- Front desk / reception
- Nurses
- Doctors
- Lab staff
- Radiology staff
- Billing staff
- Administrators

## 2. 🏗 Architecture
### System style
- Monorepo with:
- `src/` React TypeScript frontend (Vite)
- `backend/` FastAPI service (async SQLAlchemy + PostgreSQL)

### Frontend architectural patterns
- Route-level pages orchestrate feature modules and hooks
- Feature modules use reusable table/dialog primitives
- API access centralized in `src/api/client.ts` and `src/api/modules.ts`
- Server state: TanStack Query (`useQuery`, `useMutation`, invalidation)
- UI state: component-local `useState`
- Persistent UI state: `localStorage` for table layout, some module metadata
- Generic table engine:
- TanStack Table + TanStack Virtual wrapper (`VirtualTable`)
- column resize/sort/filter/selection/visibility/order persistence

### Backend architectural patterns
- FastAPI routers split by domain
- Shared async DB session dependency (`get_db`)
- JWT auth dependency (`get_current_user`) on protected endpoints
- SQLAlchemy ORM models per domain with UUID PKs and constraints
- Pydantic schemas in unified `backend/app/schemas/common.py`

### State management
- No Redux/Zustand
- TanStack Query cache is source of truth for server data
- Query invalidation on successful mutations

### API communication strategy
- `fetch` wrapper (`apiRequest`) with:
- `Authorization: Bearer <access_token>` injection
- automatic refresh token flow on `401`
- retry request after refresh
- force logout + token clear + redirect to `/auth` when refresh fails
- `api` helpers: `get/post/put/patch/delete/upload`
- Domain endpoints exposed from `src/api/modules.ts`

### Authentication flow
- Login via `/auth/login`
- Access + refresh tokens stored in localStorage keys:
- `hms_access_token`
- `hms_refresh_token`
- Session bootstrap on app mount via `/auth/me`
- Protected routes through `ProtectedRoute` wrapper

## 3. 🧱 Tech Stack
### Frontend
- React `18.3.1`
- TypeScript `5.8.x`
- Vite `5.4.x` with `@vitejs/plugin-react-swc`
- Router: `react-router-dom 6.30.x`
- Server state: `@tanstack/react-query 5.83.x`
- Tables: `@tanstack/react-table 8.21.x`, `@tanstack/react-virtual 3.13.x`
- Styling: Tailwind CSS `3.4.x` + CSS variables + `tailwindcss-animate`
- UI primitives: Radix + shadcn/ui-style components under `src/components/ui`
- Icons: `lucide-react`
- Notifications: `sonner`
- Charts: `recharts`
- Motion: `framer-motion`

### Backend
- FastAPI `0.115.6`
- Uvicorn `0.34.0`
- SQLAlchemy asyncio `2.0.36`
- asyncpg `0.30.0`
- Alembic `1.14.1`
- Pydantic `2.10.4`, pydantic-settings `2.7.1`
- Auth: python-jose + passlib + bcrypt
- File uploads: python-multipart + aiofiles

### Build/Dev
- ESLint + TypeScript ESLint
- Vitest config present (`jsdom`, alias `@`)
- Multi-stage Docker build:
- Stage 1: build frontend
- Stage 2: run FastAPI and serve built SPA static assets

## 4. 📂 Folder Structure (Rebuild Blueprint)
Create this structure:

```text
hms-react-poc/
  package.json
  vite.config.ts
  tailwind.config.ts
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  eslint.config.js
  postcss.config.js
  components.json
  .env
  Dockerfile
  src/
    main.tsx
    App.tsx
    index.css
    lib/
      utils.ts
    api/
      client.ts
      auth.ts
      modules.ts
      index.ts
    hooks/
      useAuth.ts
      useProfile.ts
      useDashboard.ts
      usePatients.ts
      useVisits.ts
      useClinical.ts
      useMedications.ts
      useLaboratory.ts
      useRadiology.ts
      useBilling.ts
      useQueue.ts
      useAppointments.ts
      useSettings.ts
      useSettingsBackfill.ts
      useTableState.ts
      useFormatter.ts
      useNumberGenerator.ts
      useUserResolver.ts
      useUsersTable.ts
      useAuditLogs.ts
      printing/
        usePrinters.ts
        useLabels.ts
      users/
        useUsers.ts
    services/
      users/
        userService.ts
        userSettingsService.ts
      printing/
        labelsMapper.ts
        printerLocalStore.ts
    utils/
      users/
        userResolver.ts
        userPermissions.ts
    types/
      users.ts
      printing.ts
    components/
      auth/
        ProtectedRoute.tsx
      layout/
        AppLayout.tsx
        TopNavigationBar.tsx
      ui/
        button.tsx
        input.tsx
        dialog.tsx
        table.tsx
        virtual-table.tsx
        column-visibility.tsx
        export-dialog.tsx
        ...
      patients/
      visits/
      clinical/
      medications/
      laboratory/
      radiology/
      billing/
      queue/
      appointments/
      users/
      labels/
      printers/
      hospitals/
      departments/
      wards/
      beds/
      master-data/
      audit/
    pages/
      auth/
      dashboard/
      patients/
      visits/
      clinical/
      medications/
      laboratory/
      radiology/
      billing/
      queue/
      appointments/
      users/
      labels/
      printers/
      hospitals/
      departments/
      wards/
      beds/
      settings/
      audit/
      profile/
      app-flow/
      NotFound.tsx
  backend/
    requirements.txt
    alembic.ini
    .env.example
    app/
      main.py
      config.py
      database.py
      auth/
        router.py
        dependencies.py
        service.py
        schemas.py
      models/
        base.py
        user.py
        patient.py
        visit.py
        clinical.py
        medication.py
        laboratory.py
        radiology.py
        billing.py
        queue.py
        appointment.py
        infrastructure.py
        printer.py
        settings.py
        audit.py
      routes/
        patients.py
        visits.py
        clinical.py
        medications.py
        laboratory.py
        radiology.py
        billing.py
        general.py
      schemas/
        common.py
    alembic/
      env.py
      versions/
        initial_schema.py
```

## 5. 🧩 Core Reusable Systems
### Theme system
- Tailwind with HSL CSS variables in `src/index.css`
- `:root` + `.dark` tokens for background/foreground/primary/etc.
- domain-specific tokens:
- `--medical-*`
- `--status-*`
- `--sidebar-*`
- utility classes like `medical-gradient`, status badges, custom scrollbar

### Utility functions
- `cn()` helper via `clsx` + `tailwind-merge`
- date/time formatting hook (`useFormatter`) driven by saved settings

### Custom hooks
Implement domain hooks for each module, each exposing:
- list query
- create mutation
- update mutation
- optional delete mutation
- optional scoped queries (patient/visit/order specific)
- toast notifications in `onSuccess`/`onError`

### Centralized configs/constants
- API base URL from `VITE_API_URL`
- API path grouping in `src/api/modules.ts` under `/api/v1/*`
- settings backfill defaults via `useSettingsBackfill`

### API layer abstraction
- `src/api/client.ts` handles all raw HTTP behavior
- `src/api/modules.ts` contains domain method maps

### Error handling system
- Throw API errors with backend `detail` fallback
- Hook-level error toasts using Sonner
- auth failure path clears tokens and redirects to `/auth`

## 6. 🔐 Authentication & Authorization
### Login
- `/auth/login` returns token pair
- `useAuth.signIn()` stores tokens then requests `/auth/me`

### Token handling
- Store in localStorage
- Refresh token exchange on `401` using `/auth/refresh`

### Protected routes
- Public route: `/auth`
- All other app routes nested under `<ProtectedRoute><AppLayout /></ProtectedRoute>`

### Role-based logic
- Backend enforces authenticated access with `get_current_user`
- Frontend maintains rich per-module permission matrix in user management UI
- Permissions templates generated by role (`createDefaultPermissions`)
- Current codebase does not fully hard-block each frontend route by role, but manages role/permissions data and editor

## 7. 📊 Data Layer
### API abstraction pattern
- Frontend:
- `apiRequest<T>()`
- typed wrappers in `modules.ts`
- hooks consume wrappers and expose typed query/mutation APIs

### Services structure
- `services/users/userService.ts`:
- maps backend user rows <-> UI user model
- role mapping DB/UI
- local extra user state storage
- `services/printing/*`:
- label template mapping
- print local metadata/log persistence

### Data models/interfaces
- Frontend interfaces in `src/types/users.ts` and `src/types/printing.ts`
- Backend ORM models + Pydantic schemas in `backend/app/models/*` + `backend/app/schemas/common.py`

### Mock/seed handling
- Frontend seeds realistic label templates when missing (`useLabels`)
- printers module can seed print jobs
- backend has `seed.py` for initial admin and migration tooling

## 8. 🎨 UI & UX Standards
### Layout patterns
- Global app shell:
- sticky top navigation with grouped dropdown navigation
- main content area below
- Dense enterprise table-first screens

### Page templates
- Standard page skeleton:
- header/title + primary action button
- KPI cards (where relevant)
- filters/search/actions toolbar
- virtualized data table
- dialogs for create/edit/view
- export dialog

### Typography & sizing
- UI tuned for dense workflow:
- frequent `text-[11px]`, compact controls (`h-7`, `h-8`)
- monospace for IDs/timestamps

### Reusable component patterns
- `VirtualTable` everywhere for large datasets
- `ColumnVisibility` for per-table column controls
- `ExportDialog` shared CSV/TSV exporter
- feature-specific `*Dialogs.tsx` and `*Table.tsx` pairs

## 9. 🧠 AI Reconstruction Instructions
Execute in this exact order.

### Step 1: Initialize project
1. Create Vite React TypeScript app.
2. Configure alias `@` -> `./src`.
3. Add Tailwind + PostCSS + shadcn-style component setup.
4. Add backend folder with FastAPI app skeleton.

### Step 2: Install dependencies
Frontend:
- react, react-dom, react-router-dom
- @tanstack/react-query, @tanstack/react-table, @tanstack/react-virtual
- tailwindcss, tailwindcss-animate, class-variance-authority, clsx, tailwind-merge
- lucide-react, sonner, recharts, framer-motion
- radix packages used by dialogs/dropdowns/select/tabs/etc.

Backend:
- fastapi, uvicorn, sqlalchemy[asyncio], asyncpg, alembic
- pydantic, pydantic-settings
- python-jose, passlib[bcrypt], bcrypt
- python-multipart, aiofiles

### Step 3: Build frontend foundation
1. Implement `src/index.css` tokenized theme and utilities.
2. Build `src/components/ui/*` primitives.
3. Add `VirtualTable`, `ColumnVisibility`, `ExportDialog` reusable systems.
4. Create `App.tsx` route map with all module routes and protected shell.

### Step 4: Implement API/auth core
1. Build `api/client.ts` with token read/write/clear + auto-refresh logic.
2. Build `api/auth.ts` + `api/modules.ts` endpoint maps.
3. Implement `useAuth` session bootstrap and sign-in/sign-out.
4. Add `ProtectedRoute` guard and redirect behavior.

### Step 5: Implement hooks by domain
For each domain hook file:
- add TypeScript interfaces for records
- add list query
- add create/update/delete mutations with cache invalidation
- include user-facing toast messages

### Step 6: Implement backend core
1. Create `config.py`, `database.py`, and async session dependency.
2. Create `auth/service.py`, JWT helpers, password hash/verify.
3. Create `auth/dependencies.py` and `get_current_user`.
4. Create auth router (`/auth/login`, `/auth/register`, `/auth/me`, `/auth/refresh`, `/auth/logout`).

### Step 7: Implement backend domain models + schemas
1. Add ORM models per domain with UUID PK mixins and timestamp mixins.
2. Add constraints matching statuses/priorities from frontend.
3. Build Pydantic request/response schemas in `schemas/common.py`.

### Step 8: Implement backend routers
Create routers for:
- patients, visits, clinical, medications, laboratory, radiology, billing
- queue, appointments, infrastructure, users, rbac, profile, printers, settings, audit, dashboard

All protected endpoints require `Depends(get_current_user)`.

### Step 9: Wire app bootstrap
1. Register CORS middleware.
2. Include auth router and all `/api/v1/*` routers.
3. Mount uploads static directory.
4. Add SPA fallback route to serve built `dist/index.html`.

### Step 10: Build feature pages/modules
1. Implement each page with compact KPI + table + dialogs pattern.
2. Recreate Users module split pane and permissions editor.
3. Recreate Labels module with visual template editor and print test.
4. Recreate Printers module with tabs (printer settings / jobs / server / logs).
5. Recreate MasterDataModule and use for hospitals/departments/wards/beds.

### Step 11: Build tooling and deployment
1. Add Vite scripts, lint/test scripts.
2. Add Docker multi-stage build:
- build frontend
- run backend serving API + SPA
3. Add `.env` + backend `.env.example` templates.

### Step 12: Validation checklist
- Login flow works with token refresh
- All routed pages load under protected shell
- CRUD mutations refresh table data without reload
- Table state persists across reloads
- Dashboard stats endpoint + cards render
- Labels/printers workflows function end-to-end
- Backend OpenAPI docs available at `/docs`

## 10. 🚀 Improvement Suggestions
Optional modernizations after faithful rebuild:

1. Replace `any`-heavy API typing with generated OpenAPI client + Zod runtime guards.
2. Add route-level permission guards from user permission matrix.
3. Add optimistic updates + error boundary + retry UX for key tables.
4. Split monolithic page files into feature slices (table, toolbar, dialogs, metrics).
5. Add comprehensive tests:
- frontend component/integration tests (Vitest + Testing Library)
- backend API tests (pytest + httpx + test DB)
6. Add observability:
- structured backend logging, request IDs, audit event enrichment.
7. Add migration safety:
- strict Alembic conventions and CI migration checks.
8. Add secure token handling improvements:
- httpOnly cookie strategy if architecture allows.
9. Add form schema validation layer (react-hook-form + zod) where currently manual.
10. Add i18n/timezone consistency strategy across frontend and backend.

---

## Non-negotiable build constraints for the AI implementing this
- Keep frontend and backend decoupled but in same repo.
- Preserve API route shape and module naming conventions.
- Preserve compact healthcare-operations UI density.
- Keep TanStack Query + TanStack Table + VirtualTable pattern as the core data UI architecture.
- Keep JWT access/refresh behavior with automatic refresh retry in API client.

## Troubleshooting propmt eg.,
- Your task = act like a senior engineer. Never modify code automatically — propose changes and wait for my approval. You need step-by-step, deep-dive analysis and trace through the full code find a root cause. You need to do a proper, comprehensive analysis and trace through the ENTIRE system step by step to find the real issue and check if there duplicate definitions too that that may be overrides. Do full root cause analysis and data-flow analysis.