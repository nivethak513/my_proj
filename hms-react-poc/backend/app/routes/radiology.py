"""Radiology routes: Orders, Reports, ProcedureList."""

import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.radiology import RadiologyOrder, RadiologyReport, ProcedureList
from app.schemas.common import (
    RadiologyOrderCreate, RadiologyOrderUpdate, RadiologyOrderOut,
    RadiologyReportCreate, RadiologyReportOut,
    ProcedureListCreate, ProcedureListOut,
)

router = APIRouter(prefix="/radiology", tags=["Radiology"])

@router.get("/orders", response_model=List[RadiologyOrderOut])
async def list_orders(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(RadiologyOrder).order_by(RadiologyOrder.created_at.desc()))
    return result.scalars().all()

@router.get("/orders/by-patient/{patient_id}", response_model=List[RadiologyOrderOut])
async def list_orders_by_patient(patient_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(RadiologyOrder).where(RadiologyOrder.patient_id == patient_id).order_by(RadiologyOrder.created_at.desc()))
    return result.scalars().all()

@router.post("/orders", response_model=RadiologyOrderOut, status_code=status.HTTP_201_CREATED)
async def create_order(body: RadiologyOrderCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    order = RadiologyOrder(**body.model_dump())
    db.add(order)
    await db.flush()
    await db.refresh(order)
    return order

@router.put("/orders/{order_id}", response_model=RadiologyOrderOut)
async def update_order(order_id: uuid.UUID, body: RadiologyOrderUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(RadiologyOrder).where(RadiologyOrder.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(order, key, value)
    await db.flush()
    await db.refresh(order)
    return order

# ── Reports ──────────────────────────────

@router.get("/reports", response_model=List[RadiologyReportOut])
async def list_reports(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(RadiologyReport).order_by(RadiologyReport.created_at.desc()))
    return result.scalars().all()

@router.get("/reports/by-order/{order_id}", response_model=List[RadiologyReportOut])
async def list_reports_by_order(order_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(RadiologyReport).where(RadiologyReport.radiology_order_id == order_id))
    return result.scalars().all()

@router.post("/reports", response_model=RadiologyReportOut, status_code=status.HTTP_201_CREATED)
async def create_report(body: RadiologyReportCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    report = RadiologyReport(**body.model_dump())
    db.add(report)
    await db.flush()
    await db.refresh(report)
    return report

# ── Procedure List (Master Data) ─────────

@router.get("/procedures", response_model=List[ProcedureListOut])
async def list_procedures(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(ProcedureList).order_by(ProcedureList.name))
    return result.scalars().all()

@router.post("/procedures", response_model=ProcedureListOut, status_code=status.HTTP_201_CREATED)
async def create_procedure(body: ProcedureListCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    proc = ProcedureList(**body.model_dump())
    db.add(proc)
    await db.flush()
    await db.refresh(proc)
    return proc

@router.delete("/procedures/{proc_id}")
async def delete_procedure(proc_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(ProcedureList).where(ProcedureList.id == proc_id))
    proc = result.scalar_one_or_none()
    if not proc:
        raise HTTPException(status_code=404, detail="Procedure not found")
    await db.delete(proc)
    return {"message": "Procedure deleted"}
