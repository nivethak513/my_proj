from datetime import date
import uuid
import pytest
 
@pytest.mark.asyncio
async def test_get_patients(client):
    response = await client.get("/api/v1/patients")
    assert response.status_code == 200
 
@pytest.mark.asyncio
async def test_create_patient(client):
    response = await client.post("/api/v1/patients", json={
        "mrn": "MRN-2026-9999",
        "barcode": "BAR-999999",
        "name":"Test User",
        "first_name": "Test",
        "last_name": "User",
        "full_name": "Test User",
        "date_of_birth":"1995-01-01",
        "age": 30,
        "gender": "Male",
        "phone": "9999999999",
        "email": "test@example.com",
        "blood_group": "O+",
        "address": "Address",
        "street_address": "Street",
        "city": "City",
        "state": "State",
        "zip_code": "000000",
        "country": "India",
        "emergency_contact": "9999999999",
        "next_of_kin_name": "Kin",
        "next_of_kin_relationship": "Brother",
        "insurance_id": "INS-TEST",
        "status": "active",
        "department": "General Medicine",
        "last_visit": "2026-02-26",
        "created_by": "admin_user",
        "modified_by": "admin_user",
    })
 
    print(response.json())
 
    assert response.status_code == 201
    data = response.json()
    assert data["mrn"] == "MRN-2026-9999"

@pytest.mark.asyncio
async def test_update_patient(client):

    create_response = await client.post("/api/v1/patients", json={
        "mrn": "MRN-TEST-0112",
        "barcode": "BAR-UP-012",
        "name": "Old Name",
        "first_name": "Old",
        "last_name": "Name",
        "full_name": "Old Name",
        "date_of_birth": "1995-01-01",
        "age": 30,
        "gender": "Male",
        "phone": "9999999999",
        "email": "old@example.com",
        "blood_group": "O+",
        "address": "Address",
        "street_address": "Street",
        "city": "City",
        "state": "State",
        "zip_code": "000000",
        "country": "India",
        "emergency_contact": "9999999999",
        "next_of_kin_name": "Kin",
        "next_of_kin_relationship": "Brother",
        "insurance_id": "INS-UP",
        "status": "active",
        "department": "General Medicine",
        "last_visit": "2026-02-26",
        "created_by": "admin_user",
        "modified_by": "admin_user",
    })

    assert create_response.status_code == 201

    patient_id = create_response.json()["id"]

    # 🔥 Step 2: Update the created patient
    update_response = await client.put(f"/api/v1/patients/{patient_id}", json={
        "mrn": "MRN-TEST-0111",
        "barcode": "BAR-UP-011",
        "name": "Updated Name",
        "first_name": "Updated",
        "last_name": "Name",
        "full_name": "Updated Name",
        "date_of_birth": "1995-01-01",
        "age": 31,
        "gender": "Male",
        "phone": "9999999999",
        "email": "updated@example.com",
        "blood_group": "O+",
        "address": "Address",
        "street_address": "Street",
        "city": "City",
        "state": "State",
        "zip_code": "000000",
        "country": "India",
        "emergency_contact": "9999999999",
        "next_of_kin_name": "Kin",
        "next_of_kin_relationship": "Brother",
        "insurance_id": "INS-UP",
        "status": "active",
        "department": "General Medicine",
        "last_visit": "2026-02-26",
        "created_by": "admin_user",
        "modified_by": "admin_user",
    })

    assert update_response.status_code == 200
    assert update_response.json()["name"] == "Updated Name"
    assert update_response.json()["age"] == 31


@pytest.mark.asyncio
async def test_delete_patient(client):
    # create the patient
    unique_mrn = f"MRN-{uuid.uuid4()}"
    unique_barcode = f"BAR-{uuid.uuid4()}"

    create_response = await client.post("/api/v1/patients", json={
        "mrn": unique_mrn,
        "barcode": unique_barcode,
        "name": "Delete Test",
        "first_name": "Delete",
        "last_name": "Test",
        "full_name": "Delete Test",
        "date_of_birth": "1995-01-01",
        "age": 30,
        "gender": "Male",
        "phone": "9999999999",
        "email": f"{uuid.uuid4()}@example.com",
        "blood_group": "O+",
        "address": "Address",
        "street_address": "Street",
        "city": "City",
        "state": "State",
        "zip_code": "000000",
        "country": "India",
        "emergency_contact": "9999999999",
        "next_of_kin_name": "Kin",
        "next_of_kin_relationship": "Brother",
        "insurance_id": "INS-DEL",
        "status": "active",
        "department": "General Medicine",
        "last_visit": "2026-02-26",
        "created_by": "admin_user",
        "modified_by": "admin_user",
    })

    assert create_response.status_code == 201
    patient_id = create_response.json()["id"]

    get_response = await client.get(f"/api/v1/patients/{patient_id}")
    assert get_response.status_code == 200

    delete_response = await client.delete(f"/api/v1/patients/{patient_id}")

    assert delete_response.status_code == 200

    get_response = await client.get(f"/api/v1/patients/{patient_id}")
    assert get_response.status_code == 404