# HMS Frontend - Patient Management System

Production-grade clinical frontend for the Hospital Management System, built with Next.js 14, TypeScript, MUI, and React Query.

## Design System

- **Theme**: Soft neutral background (#F8FAFC), white content cards, muted palette
- **Colors**: Red reserved for critical alerts only
- **Typography**: Clear hierarchy, Inter font
- **Spacing**: 8px grid
- **Accessibility**: WCAG compliant focus styles

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- MUI (Material-UI) with custom theme
- React Query (TanStack Query)
- React Hook Form + Zod
- JWT auth with interceptor

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local`:
   ```
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```

3. Run the backend (from project root):
   ```bash
   cd backend && uvicorn app.main:app --reload
   ```

4. Run the frontend:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000)

## Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (dashboard)/        # Protected dashboard layout
│   │   ├── dashboard/
│   │   ├── patients/
│   │   ├── encounters/
│   │   ├── lab/
│   │   └── admin/
│   ├── login/
│   └── providers.tsx
├── components/
│   ├── design-system/      # StatusBadge, CriticalAlertBanner
│   ├── layout/             # Sidebar, Topbar, ProtectedRoute
│   ├── lab/                # PDFViewer
│   └── timeline/           # Timeline
├── contexts/               # AuthContext
├── hooks/                  # useRole, usePatients, useLab, etc.
├── lib/                    # api-client
├── theme/                  # MUI theme
└── types/                  # API types
```

## RBAC

- **Admin**: Full access, Admin panel
- **Doctor**: Encounters, Lab review, Patient profile
- **Nurse**: Encounters, Lab review
- **Lab Technician**: Lab upload, status updates
- **Receptionist**: Dashboard, Patients

## API Integration

The frontend expects the FastAPI backend at `NEXT_PUBLIC_API_URL`. Auth uses JWT with Bearer token. The API client automatically:
- Attaches the access token to requests
- Refreshes the token on 401
- Clears tokens on refresh failure
