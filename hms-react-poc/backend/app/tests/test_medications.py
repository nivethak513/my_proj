from datetime import date
import uuid
import pytest
 
@pytest.mark.asyncio
async def test_get_medications(client):
    response = await client.get("/api/v1/medications/orders")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_create_medications(client):
    response = await client.post("/api/v1/medications/orders", json={
  "order_number": "ORD-20260302-014",
  "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
  "visit_id": "14d021a4-eae2-4cd1-95c5-9b648a3e4435",
  "patient_name": "Ananya Rao",
  "mrn": "MRN-2026-0101",
  "medication": "Metformin",
  "dose": "1000 mg",
  "route": "Oral",
  "frequency": "Twice daily",
  "status": "ordered",
  "priority": "urgent",
  "ordered_by": "Dr. Ram Kumar",
  "ordered_at": "2026-03-02T06:15:42.527Z",
  "allergy_checked": True,
  "interaction_checked": False
})
 
    print(response.json())
 
    assert response.status_code == 201
    data = response.json()
    assert data["order_number"] == "ORD-20260302-014"

@pytest.mark.asyncio
async def test_update_medications(client):

    create_response = await client.post("/api/v1/medications/orders", json={
        "order_number": "ORD-20260302-015",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "14d021a4-eae2-4cd1-95c5-9b648a3e4435",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "medication": "Metformin",
        "dose": "1000 mg",
        "route": "Oral",
        "frequency": "Twice daily",
        "status": "ordered",
        "priority": "urgent",
        "ordered_by": "Dr. Ram Kumar",
        "ordered_at": "2026-03-02T06:15:42.527Z",
        "allergy_checked": True,
        "interaction_checked": False
        })

    assert create_response.status_code == 201
    patient_id = create_response.json()["patient_id"]

    get_response_by_patient_id = await client.get(f"/api/v1/medications/orders/by_patient/{patient_id}")
    assert get_response_by_patient_id.status_code == 200

    order_id = create_response.json()["id"]

    update_response = await client.put(f"/api/v1/medications/orders/{order_id}", json={
        "order_number": "ORD-20260302-015",
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "visit_id": "14d021a4-eae2-4cd1-95c5-9b648a3e4435",
        "patient_name": "Ananya Rao",
        "mrn": "MRN-2026-0101",
        "medication": "Metformin",
        "dose": "1500 mg",
        "route": "Oral",
        "frequency": "Twice daily",
        "status": "ordered",
        "priority": "routine",
        "ordered_by": "Dr. Ram Kumar",
        "ordered_at": "2026-03-02T06:15:42.527Z",
        "allergy_checked": True,
        "interaction_checked": False
        })

    assert update_response.status_code == 200
    assert update_response.json()["dose"] == "1500 mg"
    assert update_response.json()["priority"] == "routine"

@pytest.mark.asyncio
async def test_get_medication_administration(client):
    response = await client.get("/api/v1/medications/administrations")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_create_medication_administration(client):
    response = await client.post("/api/v1/medications/administrations", json={
        "medication_order_id": "e690fd56-2705-465d-af02-e18fca7fd198",
        "scheduled_time": "2026-03-02T12:00:00.000Z",
        "medication": "Metformin 1000 mg",
        "status": "scheduled",
        "administered_by": "Nurse Priya Nair",
        "notes": "Patient tolerated well. No adverse reactions observed."
})
 
    print(response.json())
 
    assert response.status_code == 201
    assert response.json()["medication"] == "Metformin 1000 mg"

@pytest.mark.asyncio
async def test_get_medication_list(client):
    response = await client.get("/api/v1/medications/list")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_create_medication_list(client):
    response = await client.post("/api/v1/medications/list", json={
        "name": "Augmentin 625",
        "generic_name": "Amoxicillin + Clavulanic Acid",
        "category": "Antibiotic",
        "form": "Film-coated Tablet",
        "strength": "500 mg / 125 mg",
        "manufacturer": "GlaxoSmithKline",
        "is_active": True
})
 
    print(response.json())
 
    assert response.status_code == 201

@pytest.mark.asyncio
async def test_delete_medication_list(client):
    response = await client.post("/api/v1/medications/list", json={
        "name": "Lipitor 20",
        "generic_name": "Atorvastatin",
        "category": "Antihyperlipidemic",
        "form": "Tablet",
        "strength": "20 mg",
        "manufacturer": "Pfizer",
        "is_active": True
})
 
    print(response.json())
 
    assert response.status_code == 201

    med_id = response.json()["id"]

    delete_response = await client.delete(f"/api/v1/medications/list/{med_id}")

    assert delete_response.status_code == 200


