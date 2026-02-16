"""Laboratory routes: Orders, Results, Samples, TestNameList."""

import uuid
from typing import List
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.laboratory import LabOrder, LabResult, LabSample, TestNameList
from app.schemas.common import (
    LabOrderCreate, LabOrderUpdate, LabOrderOut,
    LabResultCreate, LabResultOut,
    LabSampleCreate, LabSampleOut,
    TestNameListCreate, TestNameListOut,
)

router = APIRouter(prefix="/laboratory", tags=["Laboratory"])

# ── Lab Orders ───────────────────────────

@router.get("/orders", response_model=List[LabOrderOut])
async def list_orders(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(LabOrder).order_by(LabOrder.created_at.desc()))
    return result.scalars().all()


@router.get("/orders/by-patient/{patient_id}", response_model=List[LabOrderOut])
async def list_orders_by_patient(patient_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(LabOrder).where(LabOrder.patient_id == patient_id).order_by(LabOrder.created_at.desc()))
    return result.scalars().all()


@router.post("/orders", response_model=LabOrderOut, status_code=status.HTTP_201_CREATED)
async def create_order(body: LabOrderCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    order = LabOrder(**body.model_dump())
    db.add(order)
    await db.flush()
    await db.refresh(order)
    return order


@router.put("/orders/{order_id}", response_model=LabOrderOut)
async def update_order(order_id: uuid.UUID, body: LabOrderUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(LabOrder).where(LabOrder.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(order, key, value)
    await db.flush()
    await db.refresh(order)
    return order


# ── Lab Results ──────────────────────────

@router.get("/results", response_model=List[LabResultOut])
async def list_results(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(LabResult).order_by(LabResult.created_at.desc()))
    return result.scalars().all()


@router.get("/results/by-order/{order_id}", response_model=List[LabResultOut])
async def list_results_by_order(order_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(LabResult).where(LabResult.lab_order_id == order_id))
    return result.scalars().all()


@router.post("/results", response_model=LabResultOut, status_code=status.HTTP_201_CREATED)
async def create_result(body: LabResultCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    data = body.model_dump()
    data["created_at"] = datetime.now(timezone.utc)
    lab_result = LabResult(**data)
    db.add(lab_result)
    await db.flush()
    await db.refresh(lab_result)
    return lab_result


# ── Lab Samples ──────────────────────────

@router.get("/samples", response_model=List[LabSampleOut])
async def list_samples(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(LabSample).order_by(LabSample.created_at.desc()))
    return result.scalars().all()


@router.post("/samples", response_model=LabSampleOut, status_code=status.HTTP_201_CREATED)
async def create_sample(body: LabSampleCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    sample = LabSample(**body.model_dump())
    db.add(sample)
    await db.flush()
    await db.refresh(sample)
    return sample


# ── Test Name List (Master Data) ─────────

@router.get("/test-names", response_model=List[TestNameListOut])
async def list_test_names(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(TestNameList).order_by(TestNameList.name))
    return result.scalars().all()


@router.post("/test-names", response_model=TestNameListOut, status_code=status.HTTP_201_CREATED)
async def create_test_name(body: TestNameListCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    test = TestNameList(**body.model_dump())
    db.add(test)
    await db.flush()
    await db.refresh(test)
    return test


@router.delete("/test-names/{test_id}")
async def delete_test_name(test_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    result = await db.execute(select(TestNameList).where(TestNameList.id == test_id))
    test = result.scalar_one_or_none()
    if not test:
        raise HTTPException(status_code=404, detail="Test name not found")
    await db.delete(test)
    return {"message": "Test name deleted"}
