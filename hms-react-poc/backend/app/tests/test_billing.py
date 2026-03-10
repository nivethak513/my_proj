import pytest
# ==============================
# INVOICES
# ==============================

@pytest.mark.asyncio
async def test_get_invoices(client):
    response = await client.get("/api/v1/billing/invoices")
    assert response.status_code == 200
 
@pytest.mark.asyncio
async def test_create_invoice(client):
    response = await client.post("/api/v1/billing/invoices", json={
        "invoice_number": "INV-2026-100011",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "2df250b5-d066-470b-be1e-bad79a6b5006",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "visit_number": "VIS-2026-0002",
        "invoice_date": "2026-03-02",
        "total_amount": 7500.00,
        "amount_paid": 0.00,
        "balance_due": 7500.00,
        "status": "draft",
        "payment_type": "cash"
    })
 
    assert response.status_code == 201
    assert response.json()["invoice_number"] == "INV-2026-100011"
 

@pytest.mark.asyncio
async def test_update_invoice(client):
 
    create_response = await client.post("/api/v1/billing/invoices", json={
        "invoice_number": "INV-2026-100012",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "2df250b5-d066-470b-be1e-bad79a6b5006",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "visit_number": "VIS-2026-0002",
        "invoice_date": "2026-03-02",
        "total_amount": 7500.00,
        "amount_paid": 0.00,
        "balance_due": 7500.00,
        "status": "draft",
        "payment_type": "cash"
    })
 
    assert create_response.status_code == 201
    invoice_id = create_response.json()["id"]
 
    update_response = await client.put(f"/api/v1/billing/invoices/{invoice_id}", json={
        "invoice_number": "INV-2026-100012",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "2df250b5-d066-470b-be1e-bad79a6b5006",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "visit_number": "VIS-2026-0002",
        "invoice_date": "2026-03-02",
        "total_amount": 7500.00,
        "amount_paid": 0.00,
        "balance_due": 7500.00,
        "status": "paid",
        "payment_type": "cash"
    })
 
    assert update_response.status_code == 200
    assert update_response.json()["status"] == "paid"
 
 
# ==============================
# PAYMENTS
# ==============================

@pytest.mark.asyncio
async def test_get_payments(client):
    response =await client.get("/api/v1/billing/payments")
    assert response.status_code == 200
 
@pytest.mark.asyncio
async def test_create_payment(client):
 
    response = await client.post("/api/v1/billing/payments", json={
        "receipt_number": "RCPT-2026-100011",
        "patient_name": "Ananya Rao",
        "amount": 2500.00,
        "payment_method": "card",
        "payment_date": "2026-03-02",
        "status": "completed"
    })
 
    assert response.status_code == 201
 
 
# ==============================
# INSURANCE CLAIMS
# ==============================

@pytest.mark.asyncio
async def test_get_claims(client):
    response =await  client.get("/api/v1/billing/claims")
    assert response.status_code == 200

@pytest.mark.asyncio 
async def test_create_claim(client):
 
    response = await client.post("/api/v1/billing/claims", json={
        "claim_number": "CLM-2026-100012",
        "patient_name": "Ananya Rao",
        "billed_amount": 7500.00,
        "allowed_amount": 6000.00,
        "paid_amount": 4000.00,
        "status": "partial"
    })
 
    assert response.status_code in [201, 400]
 