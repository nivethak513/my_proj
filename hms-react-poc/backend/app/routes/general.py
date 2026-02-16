"""Queue, Appointment, Infrastructure, Users, Profile, Printers, Settings, Audit, Dashboard routes."""
import uuid
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.auth.dependencies import get_current_user
from app.auth.service import hash_password
from app.models.user import User, Profile, RBACPermission
from app.models.queue import QueueToken
from app.models.appointment import Appointment
from app.models.infrastructure import Hospital, Department, Ward, Bed
from app.models.printer import Printer, LabelTemplate, PrintJob
from app.models.audit import AuditLog
from app.models.settings import ApplicationSetting
from app.models.patient import Patient
from app.models.visit import Visit
from app.models.laboratory import LabOrder
from app.models.billing import Invoice
from app.schemas.common import *

# ── Queue ────────────────────────────────
queue_router = APIRouter(prefix="/queue", tags=["Queue"])

@queue_router.get("", response_model=List[QueueTokenOut])
async def list_tokens(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(QueueToken).order_by(QueueToken.created_at.desc())); return r.scalars().all()

@queue_router.post("", response_model=QueueTokenOut, status_code=201)
async def create_token(body: QueueTokenCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    d = body.model_dump()
    if not d.get("issued_at"): d["issued_at"] = datetime.now(timezone.utc)
    t = QueueToken(**d); db.add(t); await db.flush(); await db.refresh(t); return t

@queue_router.put("/{tid}", response_model=QueueTokenOut)
async def update_token(tid: uuid.UUID, body: QueueTokenUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(QueueToken).where(QueueToken.id == tid))
    t = r.scalar_one_or_none()
    if not t: raise HTTPException(404)
    for k, v in body.model_dump(exclude_unset=True).items(): setattr(t, k, v)
    await db.flush(); await db.refresh(t); return t

# ── Appointments ─────────────────────────
appt_router = APIRouter(prefix="/appointments", tags=["Appointments"])

@appt_router.get("", response_model=List[AppointmentOut])
async def list_appts(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Appointment).order_by(Appointment.appointment_date.desc())); return r.scalars().all()

@appt_router.post("", response_model=AppointmentOut, status_code=201)
async def create_appt(body: AppointmentCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    a = Appointment(**body.model_dump()); db.add(a); await db.flush(); await db.refresh(a); return a

@appt_router.put("/{aid}", response_model=AppointmentOut)
async def update_appt(aid: uuid.UUID, body: AppointmentUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Appointment).where(Appointment.id == aid))
    a = r.scalar_one_or_none()
    if not a: raise HTTPException(404)
    for k, v in body.model_dump(exclude_unset=True).items(): setattr(a, k, v)
    await db.flush(); await db.refresh(a); return a

# ── Infrastructure ───────────────────────
infra_router = APIRouter(prefix="/infrastructure", tags=["Infrastructure"])

@infra_router.get("/hospitals", response_model=List[HospitalOut])
async def list_hospitals(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Hospital).order_by(Hospital.name)); return r.scalars().all()

@infra_router.post("/hospitals", response_model=HospitalOut, status_code=201)
async def create_hospital(body: HospitalCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    h = Hospital(**body.model_dump()); db.add(h); await db.flush(); await db.refresh(h); return h

@infra_router.get("/departments", response_model=List[DepartmentOut])
async def list_departments(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Department).order_by(Department.name)); return r.scalars().all()

@infra_router.post("/departments", response_model=DepartmentOut, status_code=201)
async def create_department(body: DepartmentCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    d = Department(**body.model_dump()); db.add(d); await db.flush(); await db.refresh(d); return d

@infra_router.get("/wards", response_model=List[WardOut])
async def list_wards(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Ward).order_by(Ward.name)); return r.scalars().all()

@infra_router.post("/wards", response_model=WardOut, status_code=201)
async def create_ward(body: WardCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    w = Ward(**body.model_dump()); db.add(w); await db.flush(); await db.refresh(w); return w

@infra_router.get("/beds", response_model=List[BedOut])
async def list_beds(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Bed).order_by(Bed.bed_number)); return r.scalars().all()

@infra_router.post("/beds", response_model=BedOut, status_code=201)
async def create_bed(body: BedCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    b = Bed(**body.model_dump()); db.add(b); await db.flush(); await db.refresh(b); return b

# ── Users ─────────────────────────────
users_router = APIRouter(prefix="/users", tags=["Users"])

@users_router.get("", response_model=List[UserOut])
async def list_users(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(User).order_by(User.created_at.desc())); return r.scalars().all()

@users_router.get("/{uid}", response_model=UserOut)
async def get_user(uid: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(User).where(User.id == uid))
    u = r.scalar_one_or_none()
    if not u: raise HTTPException(404)
    return u

@users_router.post("", response_model=UserOut, status_code=201)
async def create_user(body: UserCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    d = body.model_dump()
    pw = d.pop("password", None)
    if pw: d["password_hash"] = hash_password(pw)
    u = User(**d); db.add(u); await db.flush(); await db.refresh(u); return u

@users_router.put("/{uid}", response_model=UserOut)
async def update_user(uid: uuid.UUID, body: UserUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(User).where(User.id == uid))
    u = r.scalar_one_or_none()
    if not u: raise HTTPException(404)
    for k, v in body.model_dump(exclude_unset=True).items(): setattr(u, k, v)
    await db.flush(); await db.refresh(u); return u

@users_router.delete("/{uid}")
async def delete_user(uid: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(User).where(User.id == uid))
    u = r.scalar_one_or_none()
    if not u: raise HTTPException(404)
    await db.delete(u); return {"message": "User deleted"}

# ── RBAC ──────────────────────────────
rbac_router = APIRouter(prefix="/rbac", tags=["RBAC"])

@rbac_router.get("/permissions", response_model=List[RBACPermissionOut])
async def list_rbac(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(RBACPermission)); return r.scalars().all()

@rbac_router.post("/permissions", response_model=RBACPermissionOut, status_code=201)
async def create_rbac(body: RBACPermissionCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    p = RBACPermission(**body.model_dump()); db.add(p); await db.flush(); await db.refresh(p); return p

@rbac_router.put("/permissions/{pid}", response_model=RBACPermissionOut)
async def update_rbac(pid: uuid.UUID, body: RBACPermissionCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(RBACPermission).where(RBACPermission.id == pid))
    p = r.scalar_one_or_none()
    if not p: raise HTTPException(404)
    for k, v in body.model_dump(exclude_unset=True).items(): setattr(p, k, v)
    await db.flush(); await db.refresh(p); return p

# ── Profile ──────────────────────────────
profile_router = APIRouter(prefix="/profile", tags=["Profile"])

@profile_router.get("", response_model=ProfileOut)
async def get_profile(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Profile).where(Profile.user_id == user.id))
    p = r.scalar_one_or_none()
    if not p: raise HTTPException(404, "Profile not found")
    return p

@profile_router.put("", response_model=ProfileOut)
async def update_profile(body: ProfileUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Profile).where(Profile.user_id == user.id))
    p = r.scalar_one_or_none()
    if not p:
        p = Profile(user_id=user.id); db.add(p)
    for k, v in body.model_dump(exclude_unset=True).items(): setattr(p, k, v)
    await db.flush(); await db.refresh(p); return p

@profile_router.post("/avatar")
async def upload_avatar(file: UploadFile = File(...), db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    import os, aiofiles
    os.makedirs("uploads/avatars", exist_ok=True)
    path = f"uploads/avatars/{user.id}_{file.filename}"
    async with aiofiles.open(path, "wb") as f:
        await f.write(await file.read())
    r = await db.execute(select(Profile).where(Profile.user_id == user.id))
    p = r.scalar_one_or_none()
    if not p: p = Profile(user_id=user.id); db.add(p)
    p.avatar_url = f"/uploads/avatars/{user.id}_{file.filename}"
    await db.flush()
    return {"avatar_url": p.avatar_url}

# ── Printers ─────────────────────────────
printer_router = APIRouter(prefix="/printers", tags=["Printers"])

@printer_router.get("", response_model=List[PrinterOut])
async def list_printers(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Printer).order_by(Printer.name)); return r.scalars().all()

@printer_router.post("", response_model=PrinterOut, status_code=201)
async def create_printer(body: PrinterCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    p = Printer(**body.model_dump()); db.add(p); await db.flush(); await db.refresh(p); return p

@printer_router.get("/labels", response_model=List[LabelTemplateOut])
async def list_labels(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(LabelTemplate).order_by(LabelTemplate.name)); return r.scalars().all()

@printer_router.post("/labels", response_model=LabelTemplateOut, status_code=201)
async def create_label(body: LabelTemplateCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    l = LabelTemplate(**body.model_dump()); db.add(l); await db.flush(); await db.refresh(l); return l

@printer_router.put("/labels/{lid}", response_model=LabelTemplateOut)
async def update_label(lid: uuid.UUID, body: LabelTemplateCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(LabelTemplate).where(LabelTemplate.id == lid))
    l = r.scalar_one_or_none()
    if not l: raise HTTPException(404)
    for k, v in body.model_dump(exclude_unset=True).items(): setattr(l, k, v)
    await db.flush(); await db.refresh(l); return l

@printer_router.delete("/labels/{lid}")
async def delete_label(lid: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(LabelTemplate).where(LabelTemplate.id == lid))
    l = r.scalar_one_or_none()
    if not l: raise HTTPException(404)
    await db.delete(l); return {"message": "Deleted"}

@printer_router.get("/jobs", response_model=List[PrintJobOut])
async def list_jobs(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(PrintJob).order_by(PrintJob.created_at.desc())); return r.scalars().all()

@printer_router.post("/jobs", response_model=PrintJobOut, status_code=201)
async def create_job(body: PrintJobCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    d = body.model_dump(); d["created_at"] = datetime.now(timezone.utc)
    j = PrintJob(**d); db.add(j); await db.flush(); await db.refresh(j); return j

# ── Settings ─────────────────────────────
settings_router = APIRouter(prefix="/settings", tags=["Settings"])

@settings_router.get("", response_model=List[SettingOut])
async def list_settings(category: Optional[str] = None, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    q = select(ApplicationSetting)
    if category: q = q.where(ApplicationSetting.category == category)
    r = await db.execute(q.order_by(ApplicationSetting.key)); return r.scalars().all()

@settings_router.post("", response_model=SettingOut, status_code=201)
async def upsert_setting(body: SettingCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(ApplicationSetting).where(ApplicationSetting.key == body.key))
    s = r.scalar_one_or_none()
    if s:
        for k, v in body.model_dump(exclude_unset=True).items(): setattr(s, k, v)
    else:
        s = ApplicationSetting(**body.model_dump()); db.add(s)
    await db.flush(); await db.refresh(s); return s

# ── Audit Logs ───────────────────────────
audit_router = APIRouter(prefix="/audit", tags=["Audit"])

@audit_router.get("", response_model=List[AuditLogOut])
async def list_audit(action: Optional[str] = None, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    q = select(AuditLog)
    if action: q = q.where(AuditLog.action == action)
    r = await db.execute(q.order_by(AuditLog.timestamp.desc()).limit(100)); return r.scalars().all()

@audit_router.post("", response_model=AuditLogOut, status_code=201)
async def create_audit(body: AuditLogCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    d = body.model_dump()
    if not d.get("timestamp"): d["timestamp"] = datetime.now(timezone.utc)
    a = AuditLog(**d); db.add(a); await db.flush(); await db.refresh(a); return a

# ── Dashboard ────────────────────────────
dash_router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@dash_router.get("/stats", response_model=DashboardStats)
async def get_stats(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    tp = (await db.execute(select(func.count(Patient.id)))).scalar() or 0
    av = (await db.execute(select(func.count(Visit.id)).where(Visit.status.in_(["open","in_progress"])))).scalar() or 0
    qt = (await db.execute(select(func.count(QueueToken.id)).where(QueueToken.status.in_(["waiting","called"])))).scalar() or 0
    lo = (await db.execute(select(func.count(LabOrder.id)).where(LabOrder.status.in_(["ordered","processing"])))).scalar() or 0
    pb = (await db.execute(select(func.count(Invoice.id)).where(Invoice.status.in_(["draft","sent","partial","overdue"])))).scalar() or 0
    return DashboardStats(total_patients=tp, active_visits=av, queue_tokens=qt, lab_orders=lo, pending_bills=pb)

@dash_router.get("/activity", response_model=List[RecentActivity])
async def get_activity(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(20))
    return r.scalars().all()
