import pytest

@pytest.mark.asyncio
async def test_get_clinical_allergies(client):
    response = await client.get("/api/v1/clinical/allergies")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_create_clinical_allergies(client):
    response = await client.post("/api/v1/clinical/allergies", json={
  "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
  "allergen": "Peanuts",
  "allergy_type": "Food",
  "severity": "severe",
  "reaction": "Anaphylaxis, throat tightening",
  "status": "active"
})

    print(response.json())
 
    assert response.status_code == 201

    patient_id = response.json()["patient_id"]
    allergy_id = response.json()["id"]

    get_response_by_patient_id = await client.get(f"/api/v1/clinical/allergies/by-patient/{patient_id}")
    assert get_response_by_patient_id.status_code == 200

    updated_response = await client.put(f"/api/v1/clinical/allergies/{allergy_id}",json={
        "patient_id": "0fc105f1-0d4c-4c1b-8e3d-081179b07210",
        "allergen": "Peanuts",
        "allergy_type": "Food",
        "severity": "moderate",
        "reaction": "Anaphylaxis, throat tightening",
        "status": "active"
    })

    assert updated_response.status_code == 200
    assert updated_response.json()["severity"] == "moderate"
    
