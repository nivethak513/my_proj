# HMS Backend

## Quick Start

### 1. Create Virtual Environment
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your database URL and JWT secret
```

### 4. Run Database Migrations
```bash
# Generate initial migration from models
alembic revision --autogenerate -m "initial"

# Apply migration
alembic upgrade head
```

### 5. Seed Admin User
```bash
python seed.py
# Creates: admin@hms.local / admin123
```

### 6. Start Development Server
```bash
uvicorn app.main:app --reload --port 8000
```

### 7. Access API Docs
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Frontend Configuration

Update your frontend `.env`:
```
VITE_API_URL=http://localhost:8000
```

## API Structure

All routes are under `/api/v1/`:

| Module | Endpoints |
|--------|-----------|
| Auth | `POST /auth/login`, `POST /auth/register`, `GET /auth/me`, `POST /auth/refresh` |
| Patients | `GET/POST /api/v1/patients`, `GET/PUT/DELETE /api/v1/patients/{id}` |
| Visits | `GET/POST /api/v1/visits`, `GET /api/v1/visits/by-patient/{id}` |
| Clinical | `/api/v1/clinical/notes`, `/api/v1/clinical/vitals`, `/api/v1/clinical/allergies` |
| Medications | `/api/v1/medications/orders`, `/api/v1/medications/administrations`, `/api/v1/medications/list` |
| Laboratory | `/api/v1/laboratory/orders`, `/api/v1/laboratory/results`, `/api/v1/laboratory/samples` |
| Radiology | `/api/v1/radiology/orders`, `/api/v1/radiology/reports`, `/api/v1/radiology/procedures` |
| Billing | `/api/v1/billing/invoices`, `/api/v1/billing/payments`, `/api/v1/billing/claims` |
| Queue | `GET/POST/PUT /api/v1/queue` |
| Appointments | `GET/POST/PUT /api/v1/appointments` |
| Infrastructure | `/api/v1/infrastructure/hospitals`, `/departments`, `/wards`, `/beds` |
| Users | `GET/POST/PUT/DELETE /api/v1/users` |
| RBAC | `GET/POST/PUT /api/v1/rbac/permissions` |
| Profile | `GET/PUT /api/v1/profile`, `POST /api/v1/profile/avatar` |
| Printers | `/api/v1/printers`, `/api/v1/printers/labels`, `/api/v1/printers/jobs` |
| Settings | `GET/POST /api/v1/settings` |
| Audit | `GET/POST /api/v1/audit` |
| Dashboard | `GET /api/v1/dashboard/stats`, `GET /api/v1/dashboard/activity` |
