"""Billing routes."""
import uuid
from typing import List
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.billing import Invoice, Payment, InsuranceClaim
from app.schemas.common import (
    InvoiceCreate, InvoiceUpdate, InvoiceOut,
    PaymentCreate, PaymentOut, InsuranceClaimCreate, InsuranceClaimOut,
)

router = APIRouter(prefix="/billing", tags=["Billing"])

@router.get("/invoices", response_model=List[InvoiceOut])
async def list_invoices(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Invoice).order_by(Invoice.created_at.desc()))
    return r.scalars().all()

@router.post("/invoices", response_model=InvoiceOut, status_code=201)
async def create_invoice(body: InvoiceCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    inv = Invoice(**body.model_dump()); db.add(inv); await db.flush(); await db.refresh(inv); return inv

@router.put("/invoices/{id}", response_model=InvoiceOut)
async def update_invoice(id: uuid.UUID, body: InvoiceUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Invoice).where(Invoice.id == id))
    inv = r.scalar_one_or_none()
    if not inv: raise HTTPException(404, "Not found")
    for k, v in body.model_dump(exclude_unset=True).items(): setattr(inv, k, v)
    await db.flush(); await db.refresh(inv); return inv

@router.get("/payments", response_model=List[PaymentOut])
async def list_payments(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(Payment).order_by(Payment.created_at.desc()))
    return r.scalars().all()

@router.post("/payments", response_model=PaymentOut, status_code=201)
async def create_payment(body: PaymentCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    d = body.model_dump(); d["created_at"] = datetime.now(timezone.utc)
    p = Payment(**d); db.add(p); await db.flush(); await db.refresh(p); return p

@router.get("/claims", response_model=List[InsuranceClaimOut])
async def list_claims(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    r = await db.execute(select(InsuranceClaim).order_by(InsuranceClaim.created_at.desc()))
    return r.scalars().all()

@router.post("/claims", response_model=InsuranceClaimOut, status_code=201)
async def create_claim(body: InsuranceClaimCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    c = InsuranceClaim(**body.model_dump()); db.add(c); await db.flush(); await db.refresh(c); return c
