"""Clinical routes: Notes, Vitals, Allergies."""

import uuid
from typing import List
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.clinical import ClinicalNote, VitalSign, Allergy
from app.schemas.common import (
    ClinicalNoteCreate, ClinicalNoteUpdate, ClinicalNoteOut,
    VitalSignCreate, VitalSignOut,
    AllergyCreate, AllergyUpdate, AllergyOut,
)

router = APIRouter(prefix="/clinical", tags=["Clinical"])

# ── Clinical Notes ───────────────────────

@router.get("/notes", response_model=List[ClinicalNoteOut])
async def list_notes(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(ClinicalNote).order_by(ClinicalNote.created_at.desc()))
    return result.scalars().all()


@router.get("/notes/by-visit/{visit_id}", response_model=List[ClinicalNoteOut])
async def list_notes_by_visit(visit_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(ClinicalNote).where(ClinicalNote.visit_id == visit_id).order_by(ClinicalNote.created_at.desc()))
    return result.scalars().all()


@router.get("/notes/by-mrn/{mrn}", response_model=List[ClinicalNoteOut])
async def list_notes_by_mrn(mrn: str, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(ClinicalNote).where(ClinicalNote.mrn == mrn).order_by(ClinicalNote.created_at.desc()))
    return result.scalars().all()


@router.post("/notes", response_model=ClinicalNoteOut, status_code=status.HTTP_201_CREATED)
async def create_note(body: ClinicalNoteCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    data = body.model_dump()
    if not data.get("note_date"):
        data["note_date"] = datetime.now(timezone.utc)
    note = ClinicalNote(**data)
    db.add(note)
    await db.flush()
    await db.refresh(note)
    return note


@router.put("/notes/{note_id}", response_model=ClinicalNoteOut)
async def update_note(note_id: uuid.UUID, body: ClinicalNoteUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(ClinicalNote).where(ClinicalNote.id == note_id))
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(note, key, value)
    await db.flush()
    await db.refresh(note)
    return note


# ── Vital Signs ──────────────────────────

@router.get("/vitals", response_model=List[VitalSignOut])
async def list_vitals(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(VitalSign).order_by(VitalSign.created_at.desc()))
    return result.scalars().all()


@router.get("/vitals/by-visit/{visit_id}", response_model=List[VitalSignOut])
async def list_vitals_by_visit(visit_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(VitalSign).where(VitalSign.visit_id == visit_id).order_by(VitalSign.recorded_at.desc()))
    return result.scalars().all()


@router.get("/vitals/by-mrn/{mrn}", response_model=List[VitalSignOut])
async def list_vitals_by_mrn(mrn: str, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(VitalSign).where(VitalSign.mrn == mrn).order_by(VitalSign.recorded_at.desc()))
    return result.scalars().all()


@router.post("/vitals", response_model=VitalSignOut, status_code=status.HTTP_201_CREATED)
async def create_vital(body: VitalSignCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    data = body.model_dump()
    if not data.get("recorded_at"):
        data["recorded_at"] = datetime.now(timezone.utc)
    data["created_at"] = datetime.now(timezone.utc)
    vital = VitalSign(**data)
    db.add(vital)
    await db.flush()
    await db.refresh(vital)
    return vital


# ── Allergies ────────────────────────────

@router.get("/allergies", response_model=List[AllergyOut])
async def list_allergies(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(Allergy).order_by(Allergy.created_at.desc()))
    return result.scalars().all()


@router.get("/allergies/by-patient/{patient_id}", response_model=List[AllergyOut])
async def list_allergies_by_patient(patient_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(Allergy).where(Allergy.patient_id == patient_id).order_by(Allergy.created_at.desc()))
    return result.scalars().all()


@router.post("/allergies", response_model=AllergyOut, status_code=status.HTTP_201_CREATED)
async def create_allergy(body: AllergyCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    allergy = Allergy(**body.model_dump())
    db.add(allergy)
    await db.flush()
    await db.refresh(allergy)
    return allergy


@router.put("/allergies/{allergy_id}", response_model=AllergyOut)
async def update_allergy(allergy_id: uuid.UUID, body: AllergyUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(Allergy).where(Allergy.id == allergy_id))
    allergy = result.scalar_one_or_none()
    if not allergy:
        raise HTTPException(status_code=404, detail="Allergy not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(allergy, key, value)
    await db.flush()
    await db.refresh(allergy)
    return allergy
