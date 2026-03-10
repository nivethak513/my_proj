import pytest

@pytest.mark.asyncio
async def test_get_clinical_vitals(client):
    response = await client.get("/api/v1/clinical/vitals")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_create_clinical_notes(client):
    response = await client.post("/api/v1/clinical/vitals", json={
    "visit_id": "14d021a4-eae2-4cd1-95c5-9b648a3e4435",
    "patient_name": "Ananya Rao",
    "mrn": "MRN-2026-0101",
    "recorded_at": "2026-03-08T09:15:00Z",
    "temperature": 98.6,
    "pulse": 72,
    "bp_systolic": 120,
    "bp_diastolic": 80,
    "spo2": 98,
    "respiratory_rate": 16,
    "recorded_by": "Nurse Priya"
})

    print(response.json())
 
    assert response.status_code == 201

    visit_id = response.json()["visit_id"]
    mrn = response.json()["mrn"]

    get_response_by_visit_id = await client.get(f"/api/v1/clinical/vitals/by-visit/{visit_id}")
    assert get_response_by_visit_id.status_code == 200

    get_response_by_mrn = await client.get(f"/api/v1/clinical/vitals/by-mrn/{mrn}")
    assert get_response_by_mrn.status_code == 200
