import uuid
import pytest
 
# ==============================
# Radiology ORDERS
# ==============================
@pytest.mark.asyncio 
async def test_get_radiology_orders(client):
    response = await client.get("/api/v1/radiology/orders")
    assert response.status_code == 200
 
@pytest.mark.asyncio
async def test_create_radiology_order(client):
    response = await client.post("/api/v1/radiology/orders", json={
        "order_number": "RAD-20260302-002",
        "accession_number": "ACC-789457",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "2df250b5-d066-470b-be1e-bad79a6b5006",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "procedure_name": "Ultrasound Pelvis",
        "modality": "Ultrasound",
        "body_part": "Pelvis",
        "status": "ordered",
        "priority": "routine",
        "ordered_by": "Dr. Ram Kumar",
        "scheduled_date": "2026-03-03T12:00:00.000Z",
        "has_critical_finding": False
})
 
    assert response.status_code == 201
    assert response.json()["order_number"] == "RAD-20260302-002"
    patient_id = response.json()["patient_id"]
    response = await client.get(f"/api/v1/radiology/orders/by-patient/{patient_id}")
    assert response.status_code in [200, 404]
 
@pytest.mark.asyncio
async def test_update_radiology_order(client):
 
    create_response = await client.post("/api/v1/radiology/orders", json={
        "order_number": "RAD-20260302-003",
        "accession_number": "ACC-789458",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "2df250b5-d066-470b-be1e-bad79a6b5006",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "procedure_name": "Chest X-Ray",
        "modality": "X-Ray",
        "body_part": "Chest",
        "status": "ordered",
        "priority": "routine",
        "ordered_by": "Dr. Ram Kumar",
        "scheduled_date": "2026-03-03T15:45:00.000Z",
        "has_critical_finding": False

    })
 
    assert create_response.status_code == 201
    order_id = create_response.json()["id"]
 
    update_response = await client.put(f"/api/v1/radiology/orders/{order_id}", json={
       "order_number": "RAD-20260302-003",
        "accession_number": "ACC-789458",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "2df250b5-d066-470b-be1e-bad79a6b5006",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "procedure_name": "Chest X-Ray",
        "modality": "X-Ray",
        "body_part": "Chest",
        "status": "completed",
        "priority": "routine",
        "ordered_by": "Dr. Ram Kumar",
        "scheduled_date": "2026-03-03T15:45:00.000Z",
        "has_critical_finding": False
    })
 
    assert update_response.status_code == 200
    assert update_response.json()["status"] == "completed"
 
 
# ==============================
# LAB RESULTS
# ==============================
@pytest.mark.asyncio
async def test_get_radiology_reports(client):
    response = await client.get("/api/v1/radiology/reports")
    assert response.status_code == 200
 
@pytest.mark.asyncio
async def test_create_radiology_reports(client):
 
    response = await client.post("/api/v1/radiology/reports", json={
        "radiology_order_id": "b2a1e71a-226c-4312-a176-1fd8f5ee3854",
        "findings": "Mild hepatomegaly noted. No focal liver lesions identified. No free fluid in the abdomen.",
        "impression": "Mild enlargement of the liver without focal abnormality.",
        "technique": "CT abdomen performed with intravenous contrast in axial sections.",
        "reported_by": "Dr. Ram Kumar",
        "verified_by": "Dr. Ram Kumar",
        "is_critical": False,
        "critical_communicated_to": ""
            })
 
    assert response.status_code == 201

    order_id = response.json()["radiology_order_id"]
    response = await client.get(f"/api/v1/laboratory/results/by-order/{order_id}")
    assert response.status_code in [200, 404]
 
 
# ==============================
# LAB SAMPLES
# ==============================
 
@pytest.mark.asyncio
async def test_get_radiology_procedures(client):
    response = await client.get("/api/v1/radiology/procedures")
    assert response.status_code == 200
 
@pytest.mark.asyncio
async def test_create_radiology_procedures(client):
    response = await client.post("/api/v1/radiology/procedures", json={
       
        "name": "MRI Brain with Contrast",
        "modality": "MRI",
        "body_part": "Brain",
        "category": "Neuro Imaging",
        "is_active": True
    })
 
    assert response.status_code == 201

@pytest.mark.asyncio
 
async def test_delete_radiology_procedures(client):
    response = await client.post("/api/v1/radiology/procedures", json={
       
            "name": "CT Pulmonary Angiography",
            "modality": "CT",
            "body_part": "Chest",
            "category": "Thoracic Imaging",
            "is_active": True
    })
 
    assert response.status_code == 201
    id = response.json()["id"]
 
    # delete created test
    delete_response = await client.delete(f"/api/v1/radiology/procedures/{id}")
    assert delete_response.status_code == 200