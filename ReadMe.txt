docker-compose down

docker-compose build --no-cache

docker-compose up


docker-compose down -v

docker-compose up --build


http://hocs-api-lxkr5gi6ca-nw.a.run.app/docs
http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/

http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8

{
    "first_name": "Tony",
    "last_name": "Stark",
    "date_of_birth": "1970-05-29",
    "gender": "Male",
    "phone": "666666666",
    "email": "tony.stark@starkindustries.com"
}

{
    "first_name": "Arun",
    "last_name": "Srinivasan",
    "date_of_birth": "1947-09-15",
    "gender": "Male",
    "phone": "666666666",
    "email": "arun.srinivasan@hocs.com"
  }

http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/{PATIENT_ID}/vitals

http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/vitals

{
  "type": "blood_pressure",
  "measured_at": "2026-01-16T10:00:00",
  "value": {
    "systolic": 120,
    "diastolic": 80
  }
}


http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/{PATIENT_ID}/medical-history


http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/medical-history

{
  "category": "Allergy",
  "description": "Peanut allergy since childhood"
}


http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/{PATIENT_ID}/diagnoses
http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/diagnoses
{
  "code": "I10",
  "name": "Essential Hypertension",
  "status": "active",
  "diagnosed_at": "2024-11-12T00:00:00",
  "notes": "Controlled with medication"
}


http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/{PATIENT_ID}/lab-reports

http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/lab-reports
{
  "report_type": "Blood Test",
  "file_name": "cbc_report.pdf",
  "file_url": "https://storage.example.com/reports/cbc_report.pdf",
  "content_type": "application/pdf"
}


http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8


pm.environment.set("PATIENT_ID", pm.response.json().id);


DELETE Lab report
http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/lab-reports/4424fc71-ba0b-497b-baa0-c3d6738d6c97




GET http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/timeline

GET http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/timeline?include_deleted=true


DELETE /patients/{patient_id}/diagnoses/{diagnosis_id}


Admin history view (includes deleted)

GET /patients/{patient_id}/timeline?include_deleted=true
GET /patients/{patient_id}/lab-reports?include_deleted=true
GET /patients/{patient_id}/diagnoses?include_deleted=true
GET /patients/{patient_id}/vitals?include_deleted=true
GET /patients/{patient_id}/medical-history?include_deleted=true



------------------------------------------------------------------------------------------------------------------------------------------

Add role-based access (doctor vs admin)

-----------------------------------------------------------------------------------------------------------------------------------------------------------------


http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/timeline

http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/timeline?include_deleted=true

http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/lab-reports?include_deleted=true

http://hocs-api-lxkr5gi6ca-nw.a.run.app/patients/794e9318-c88d-46ad-ba57-c541f30cf4e8/lab-reports?include_deleted=false


--------------- TERRAFORM -------------------

# Choco & terraform installation

Set-ExecutionPolicy Bypass -Scope Process

Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://chocolatey.org/install.ps1')) 

choco install terraform


# upload docker to container registry  - git bash #

gcloud artifacts repositories create hocs-repo --repository-format=docker --location=europe-west2 --description="HOCS backend images"

gcloud artifacts repositories list --location=europe-west2

gcloud builds submit --tag europe-west2-docker.pkg.dev/eucautomation/hocs-repo/hocs-backend:1.0 .

gcloud artifacts docker images list europe-west2-docker.pkg.dev/eucautomation/hocs-repo

https://console.cloud.google.com/artifacts/docker/eucautomation?project=eucautomation


# reload IAM to access for allUsers

gcloud run services add-iam-policy-binding hocs-api --region=europe-west2 --member="allUsers" --role="roles/run.invoker"



S C:\Users\aruns\Downloads> .\cloud-sql-proxy.x64.exe eucautomation:europe-west2:hocs-pg --port 5432

python -c "import psycopg2; psycopg2.connect(host='127.0.0.1', port=5432, dbname='hocs_db', user='hocs_user', password='YOUR_PASSWORD'); print('connected')"






