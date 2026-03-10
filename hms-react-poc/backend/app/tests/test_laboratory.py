import uuid
import pytest
 
# ==============================
# LABORATORY ORDERS
# ==============================
@pytest.mark.asyncio
async def test_get_laboratory_orders(client):
    response = await client.get("/api/v1/laboratory/orders")
    assert response.status_code == 200
 
 
@pytest.mark.asyncio
async def test_create_laboratory_order(client):
    response = await client.post("/api/v1/laboratory/orders", json={
        "order_number": "LAB-2026-10111",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "2df250b5-d066-470b-be1e-bad79a6b5006",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "test_name": "Complete Blood Count",
        "category": "Hematology",
        "sample_id": "SMP-10011",
        "status": "ordered",
        "priority": "routine",
        "ordered_by": "Dr. Ram Kumar",
        "ordered_at": "2026-03-02T07:13:15.998Z",
        "is_critical": False
    })
 
    assert response.status_code == 201
    assert response.json()["order_number"] == "LAB-2026-10111"
 
    patient_id = response.json()["patient_id"]
    response = await client.get(f"/api/v1/laboratory/orders/by-patient/{patient_id}")
    assert response.status_code in [200, 404]
 
 
@pytest.mark.asyncio
async def test_update_laboratory_order(client):
 
    create_response = await client.post("/api/v1/laboratory/orders", json={
        "order_number": "LAB-2026-100132",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "2df250b5-d066-470b-be1e-bad79a6b5006",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "test_name": "Thyroid Test",
        "category": "Biochemistry",
        "sample_id": "SMP-10013",
        "status": "ordered",
        "priority": "urgent",
        "ordered_by": "Dr. Ram Kumar",
        "ordered_at": "2026-03-02T07:30:00.000Z",
        "is_critical": False
    })
 
    assert create_response.status_code == 201
    order_id = create_response.json()["id"]
 
    update_response = await client.put(f"/api/v1/laboratory/orders/{order_id}", json={
        "order_number": "LAB-2026-100132",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "2df250b5-d066-470b-be1e-bad79a6b5006",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "test_name": "Thyroid Test",
        "category": "Biochemistry",
        "sample_id": "SMP-10013",
        "status": "processing",
        "priority": "urgent",
        "ordered_by": "Dr. Ram Kumar",
        "ordered_at": "2026-03-02T07:30:00.000Z",
        "is_critical": False
    })
 
    assert update_response.status_code == 200
    assert update_response.json()["status"] == "processing"
 
 
# ==============================
# LAB RESULTS
# ==============================
 
@pytest.mark.asyncio
async def test_get_lab_results(client):
    response = await client.get("/api/v1/laboratory/results")
    assert response.status_code == 200
 
 
@pytest.mark.asyncio
async def test_create_lab_result(client):
 
    response = await client.post("/api/v1/laboratory/results", json={
        "lab_order_id": "9e69542b-1427-48f6-9b49-55a45c5a86be",
        "parameter": "Troponin I",
        "value": "1.8",
        "unit": "ng/mL",
        "reference_range": "0.00 - 0.04",
        "interpretation": "critical_high"
    })
 
    assert response.status_code == 201

    order_id = response.json()["id"]
    response = await client.get(f"/api/v1/laboratory/results/by-order/{order_id}")
    assert response.status_code in [200, 404]
 
 
# ==============================
# LAB SAMPLES
# ==============================
 
@pytest.mark.asyncio
async def test_get_lab_samples(client):
    response = await client.get("/api/v1/laboratory/samples")
    assert response.status_code == 200
 
 
@pytest.mark.asyncio
async def test_create_lab_sample(client):
    response = await client.post("/api/v1/laboratory/samples", json={
        "sample_id": "SMP-2002",
    })
 
    assert response.status_code == 201
 
 
# ==============================
# TEST NAMES
# ==============================
 
@pytest.mark.asyncio
async def test_get_test_names(client):
    response = await client.get("/api/v1/laboratory/test-names")
    assert response.status_code == 200
 
 
@pytest.mark.asyncio
async def test_create_test_name(client):
    response = await client.post("/api/v1/laboratory/test-names", json={
        "name": "Liver Function Test",
        "category": "Biochemistry",
        "description": "Measures liver enzymes"
    })
 
    assert response.status_code == 201
    test_id = response.json()["id"]
 
    # delete created test
    delete_response = await client.delete(f"/api/v1/laboratory/test-names/{test_id}")
    assert delete_response.status_code in [200, 204]