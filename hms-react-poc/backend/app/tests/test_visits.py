from datetime import date
import uuid

import pytest

@pytest.mark.asyncio
async def test_get_visits(client):
    response = await client.get("/api/v1/visits")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_create_visit(client):
    response = await client.post("/api/v1/visits", json={
        "visit_number": "VIS-2026-0004",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "visit_type": "ipd",
        "status": "open",
        "department": "Clinical Services",
        "doctor": "Ram Kumar",
        "visit_date": "2026-03-01",
        "ward": "General Ward - A",
        "bed": "GW-A-01",
        "payment_type": "Insurance"
        })
 
    print(response.json())
 
    assert response.status_code == 201
    data = response.json()
    assert data["visit_number"] == "VIS-2026-0004"

@pytest.mark.asyncio
async def test_update_visit(client):

    create_response = await client.post("/api/v1/visits", json={
        "visit_number": "VIS-2026-0003",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "visit_type": "ipd",
        "status": "open",
        "department": "Clinical Services",
        "doctor": "Ram Kumar",
        "visit_date": "2026-03-01",
        "ward": "General Ward - A",
        "bed": "GW-A-01",
        "payment_type": "Insurance"
        })

    assert create_response.status_code == 201

    visit_id = create_response.json()["id"]

    update_response = await client.put(f"/api/v1/visits/{visit_id}", json={
        "visit_number": "VIS-2026-0003",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "visit_type": "opd",
        "status": "closed",
        "department": "Clinical Services",
        "doctor": "Ram Kumar",
        "visit_date": "2026-03-01",
        "ward": "General Ward - A",
        "bed": "GW-A-01",
        "payment_type": "Insurance"
        })

    assert update_response.status_code == 200
    assert update_response.json()["status"] == "closed"
    assert update_response.json()["visit_type"] == "opd"

@pytest.mark.asyncio
async def test_delete_visit(client):

    create_response = await client.post("/api/v1/visits", json={
        "visit_number": "VIS-2026-0004",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "visit_type": "ipd",
        "status": "open",
        "department": "Clinical Services",
        "doctor": "Ram Kumar",
        "visit_date": "2026-03-01",
        "ward": "General Ward - A",
        "bed": "GW-A-01",
        "payment_type": "Insurance"
    })

    assert create_response.status_code == 201
    visit_id = create_response.json()["id"]
    patient_id = create_response.json()["patient_id"]

    get_response_by_patient_id = await client.get(f"/api/v1/visits/by_patient/{patient_id}")
    assert get_response_by_patient_id.status_code == 200

    get_response = await client.get(f"/api/v1/visits/{visit_id}")
    assert get_response.status_code == 200

    delete_response = await client.delete(f"/api/v1/visits/{visit_id}")

    assert delete_response.status_code == 200

    get_response = await client.get(f"/api/v1/visits/{visit_id}")
    assert get_response.status_code == 404