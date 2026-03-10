import uuid
import pytest
 
# ==============================
# HOSPITALS
# ==============================
@pytest.mark.asyncio
async def test_get_hospitals(client):
    response = await client.get("/api/v1/infrastructure/hospitals")
    assert response.status_code == 200
 
@pytest.mark.asyncio
async def test_create_hospital(client):
    response = await client.post("/api/v1/infrastructure/hospitals", json={
        "name": "City Care Hospital",
        "code": "CCH-00111",
        "address": "123 Main Road",
        "city": "Hyderabad",
        "state": "Telangana",
        "country": "India",
        "phone": "9876543210",
        "email": "info@citycare.com",
        "status": "active"
    })
 
    assert response.status_code == 201
    assert response.json()["name"] == "City Care Hospital"
 
 
# ==============================
# DEPARTMENTS
# ==============================
 
@pytest.mark.asyncio
async def test_get_departments(client):
    response = await client.get("/api/v1/infrastructure/departments")
    assert response.status_code == 200
 
 
@pytest.mark.asyncio
async def test_create_department(client):
 
    response = await client.post("/api/v1/infrastructure/departments", json={
        "name": "Orthopedics",
        "code": "OOR-00111",
        "description": "Orthopedics refers to genes in different species that evolved from a common ancestral gene through speciation and typically retain similar biological functions",
        "status": "active"
    })
 
    assert response.status_code == 201
    assert response.json()["name"] == "Orthopedics"
 
 
# ==============================
# WARDS
# ==============================
 
@pytest.mark.asyncio
async def test_get_wards(client):
    response = await client.get("/api/v1/infrastructure/wards")
    assert response.status_code == 200
 
 
@pytest.mark.asyncio
async def test_create_ward(client):
 
    response = await client.post("/api/v1/infrastructure/wards", json={
        "name": "Normal ward",
        "code": "NW-00111",
        "department_id": "fa503b05-7670-4b0d-a199-b01f7fe1f578",
        "capacity": 20,
        "status": "active"
    })
 
    # May return 400 if department_id FK fails
    assert response.status_code == 201
 
 
# ==============================
# BEDS
# ==============================
 
@pytest.mark.asyncio
async def test_get_beds(client):
    response = await client.get("/api/v1/infrastructure/beds")
    assert response.status_code == 200
 
 
@pytest.mark.asyncio
async def test_create_bed(client):
 
    response = await client.post("/api/v1/infrastructure/beds", json={
        "bed_number": "B-10111",
        "ward_id": "a960539b-a672-4967-9b10-58dbcb2babfe",
        "bed_type": "general",
        "status": "available"
    })
 
    # May fail if ward_id doesn't exist
    assert response.status_code == 201
 