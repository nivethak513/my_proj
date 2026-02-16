"""Medication routes: Orders, Administrations, MedicationList."""

import uuid
from typing import List
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.medication import MedicationOrder, MedicationAdministration, MedicationList
from app.schemas.common import (
    MedicationOrderCreate, MedicationOrderUpdate, MedicationOrderOut,
    MedAdminCreate, MedAdminOut,
    MedicationListCreate, MedicationListOut,
)

router = APIRouter(prefix="/medications", tags=["Medications"])

# ── Medication Orders ────────────────────

@router.get("/orders", response_model=List[MedicationOrderOut])
async def list_orders(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(MedicationOrder).order_by(MedicationOrder.created_at.desc()))
    return result.scalars().all()


@router.get("/orders/by-patient/{patient_id}", response_model=List[MedicationOrderOut])
async def list_orders_by_patient(patient_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(MedicationOrder).where(MedicationOrder.patient_id == patient_id).order_by(MedicationOrder.created_at.desc()))
    return result.scalars().all()


@router.post("/orders", response_model=MedicationOrderOut, status_code=status.HTTP_201_CREATED)
async def create_order(body: MedicationOrderCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    order = MedicationOrder(**body.model_dump())
    db.add(order)
    await db.flush()
    await db.refresh(order)
    return order


@router.put("/orders/{order_id}", response_model=MedicationOrderOut)
async def update_order(order_id: uuid.UUID, body: MedicationOrderUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(MedicationOrder).where(MedicationOrder.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(order, key, value)
    await db.flush()
    await db.refresh(order)
    return order


# ── Medication Administration ────────────

@router.get("/administrations", response_model=List[MedAdminOut])
async def list_administrations(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(MedicationAdministration).order_by(MedicationAdministration.created_at.desc()))
    return result.scalars().all()


@router.post("/administrations", response_model=MedAdminOut, status_code=status.HTTP_201_CREATED)
async def create_administration(body: MedAdminCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    data = body.model_dump()
    data["created_at"] = datetime.now(timezone.utc)
    admin = MedicationAdministration(**data)
    db.add(admin)
    await db.flush()
    await db.refresh(admin)
    return admin


# ── Medication List (Master Data) ────────

@router.get("/list", response_model=List[MedicationListOut])
async def list_medications(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(MedicationList).order_by(MedicationList.name))
    return result.scalars().all()


@router.post("/list", response_model=MedicationListOut, status_code=status.HTTP_201_CREATED)
async def create_medication(body: MedicationListCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    med = MedicationList(**body.model_dump())
    db.add(med)
    await db.flush()
    await db.refresh(med)
    return med


@router.delete("/list/{med_id}")
async def delete_medication(med_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(MedicationList).where(MedicationList.id == med_id))
    med = result.scalar_one_or_none()
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
    await db.delete(med)
    return {"message": "Medication deleted"}
