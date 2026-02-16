"""Visit CRUD routes."""

import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.visit import Visit
from app.schemas.common import VisitCreate, VisitUpdate, VisitOut

router = APIRouter(prefix="/visits", tags=["Visits"])


@router.get("", response_model=List[VisitOut])
async def list_visits(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(Visit).order_by(Visit.created_at.desc()))
    return result.scalars().all()


@router.get("/by-patient/{patient_id}", response_model=List[VisitOut])
async def list_visits_by_patient(patient_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(Visit).where(Visit.patient_id == patient_id).order_by(Visit.created_at.desc()))
    return result.scalars().all()


@router.get("/{visit_id}", response_model=VisitOut)
async def get_visit(visit_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(Visit).where(Visit.id == visit_id))
    visit = result.scalar_one_or_none()
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")
    return visit


@router.post("", response_model=VisitOut, status_code=status.HTTP_201_CREATED)
async def create_visit(body: VisitCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    visit = Visit(**body.model_dump())
    db.add(visit)
    await db.flush()
    await db.refresh(visit)
    return visit


@router.put("/{visit_id}", response_model=VisitOut)
async def update_visit(visit_id: uuid.UUID, body: VisitUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(Visit).where(Visit.id == visit_id))
    visit = result.scalar_one_or_none()
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(visit, key, value)
    await db.flush()
    await db.refresh(visit)
    return visit


@router.delete("/{visit_id}")
async def delete_visit(visit_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(Visit).where(Visit.id == visit_id))
    visit = result.scalar_one_or_none()
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")
    await db.delete(visit)
    return {"message": "Visit deleted"}
