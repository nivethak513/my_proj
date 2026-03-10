import pytest

@pytest.mark.asyncio
async def test_get_clinical_notes(client):
    response = await client.get("/api/v1/clinical/notes")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_create_clinical_notes(client):
    response = await client.post("/api/v1/clinical/notes", json={
  "visit_id": "14d021a4-eae2-4cd1-95c5-9b648a3e4435",
  "visit_number": "VIS-2026-0001",
  "patient_name": "Ananya Rao",
  "mrn": "MRN-2026-0101",
  "note_type": "nursing",
  "title": "Evening Vital Monitoring",
  "content": "Patient resting comfortably. Blood pressure 118/76 mmHg, heart rate 74 bpm, oxygen saturation 98%. Administered prescribed evening medication. No adverse reactions observed.",
  "author": "Priya Nair",
  "author_role": "Staff Nurse",
  "status": "signed",
  "note_date": "2026-03-01T20:15:00.000Z",
  "department": "Cardiology"
})
 
    print(response.json())
 
    assert response.status_code == 201
    
@pytest.mark.asyncio
async def test_update_clinical_notes(client):

    create_response = await client.post("/api/v1/clinical/notes", json={
  "visit_id": "14d021a4-eae2-4cd1-95c5-9b648a3e4435",
  "visit_number": "VIS-2026-0001",
  "patient_name": "Ananya Rao",
  "mrn": "MRN-2026-0101",
  "note_type": "discharge",
  "title": "Discharge Summary - Stable Condition",
  "content": "Patient admitted with chest discomfort. ECG and cardiac enzymes were monitored for 48 hours. Symptoms improved with medication. Patient discharged in stable condition with follow-up scheduled after one week.",
  "author": "Dr. Ram Kumar",
  "author_role": "Cardiologist",
  "status": "signed",
  "note_date": "2026-03-03T11:30:00.000Z",
  "department": "Cardiology"
})

    assert create_response.status_code == 201

    note_id = create_response.json()["id"]

    update_response =await client.put(f"/api/v1/clinical/notes/{note_id}", json={
    "visit_id": "14d021a4-eae2-4cd1-95c5-9b648a3e4435",
    "visit_number": "VIS-2026-0001",
    "patient_name": "Ananya Rao",
    "mrn": "MRN-2026-0101",
    "note_type": "discharge",
    "title": "Discharge Summary - Stable Condition",
    "content": "Patient admitted with chest discomfort. ECG and cardiac enzymes were monitored for 48 hours. Symptoms improved with medication. Patient discharged in stable condition with follow-up scheduled after one week.",
    "author": "Dr. Ram Kumar",
    "author_role": "Cardiologist",
    "status": "draft",
    "note_date": "2026-03-03T11:30:00.000Z",
    "department": "Cardiology"
})

    assert update_response.status_code == 200
    assert update_response.json()["status"] == "draft"

@pytest.mark.asyncio
async def test_get_clinical_note_by_id(client):

    create_response = await client.post("/api/v1/clinical/notes", json={
    "visit_id": "14d021a4-eae2-4cd1-95c5-9b648a3e4435",
    "visit_number": "VIS-2026-0001",
    "patient_name": "Ananya Rao",
    "mrn": "MRN-2026-0101",
    "note_type": "progress",
    "title": "Day 2 Clinical Progress",
    "content": "Patient reports mild improvement in chest discomfort. Blood pressure stable at 120/78 mmHg. ECG shows no new changes. Continue current medications and observe for next 24 hours.",
    "author": "Dr. Ram Kumar",
    "author_role": "Cardiologist",
    "status": "draft",
    "note_date": "2026-03-05T10:30:00Z",
    "department": "Cardiology"
})

    assert create_response.status_code == 201
    visit_id = create_response.json()["visit_id"]
    mrn = create_response.json()["mrn"]

    get_response_by_visit_id = await client.get(f"/api/v1/clinical/notes/by-visit/{visit_id}")
    assert get_response_by_visit_id.status_code == 200

    get_response_by_mrn = await client.get(f"/api/v1/clinical/notes/by-mrn/{mrn}")
    assert get_response_by_mrn.status_code == 200
