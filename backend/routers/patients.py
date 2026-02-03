from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import crud
from database import get_db
from schemas import (
    PatientCreate,
    PatientUpdate,
    PatientResponse,
    VitalCreate,
    VitalResponse,
    MedicalHistoryCreate,
    MedicalHistoryResponse,
    DiagnosisCreate,
    DiagnosisResponse,
    LabReportCreate,
    LabReportResponse,
    PatientTimelineResponse,
)

router = APIRouter(prefix="/patients", tags=["patients"])


# -------------------------------------------------------------------
# Patients (GET / POST / PUT / SOFT DELETE)
# -------------------------------------------------------------------

@router.get("/", response_model=list[PatientResponse])
def list_patients(skip: int = 0, limit: int = 10, db: Session = Depends(get_db)):
    return crud.get_patients(db, skip=skip, limit=limit)


@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: UUID, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")

    # Hide soft-deleted children from the response
    patient.vitals = [v for v in patient.vitals if not getattr(v, "is_deleted", False)]
    patient.medical_history = [h for h in patient.medical_history if not getattr(h, "is_deleted", False)]
    patient.diagnoses = [d for d in patient.diagnoses if not getattr(d, "is_deleted", False)]
    patient.lab_reports = [r for r in patient.lab_reports if not getattr(r, "is_deleted", False)]

    return patient


@router.post("/", response_model=PatientResponse, status_code=status.HTTP_201_CREATED)
def create_patient(patient: PatientCreate, db: Session = Depends(get_db)):
    return crud.create_patient(db, patient)


@router.put("/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: UUID, patient: PatientUpdate, db: Session = Depends(get_db)):
    updated = crud.update_patient(db, str(patient_id), patient)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return updated


@router.delete("/{patient_id}")
def archive_patient(patient_id: UUID, db: Session = Depends(get_db)):
    archived = crud.soft_delete_patient(db, str(patient_id))
    if not archived:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return {"message": "Patient archived successfully"}


# -------------------------------------------------------------------
# Vitals (POST + HISTORY GET + SOFT DELETE)
# -------------------------------------------------------------------

@router.post("/{patient_id}/vitals", response_model=VitalResponse, status_code=status.HTTP_201_CREATED)
def create_vital(patient_id: UUID, vital: VitalCreate, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return crud.add_vital(db, str(patient_id), vital)


@router.get("/{patient_id}/vitals", response_model=list[VitalResponse])
def get_vitals(patient_id: UUID, include_deleted: bool = False, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return crud.list_vitals(db, str(patient_id), include_deleted=include_deleted)


@router.delete("/{patient_id}/vitals/{vital_id}")
def archive_vital(patient_id: UUID, vital_id: UUID, db: Session = Depends(get_db)):
    archived = crud.soft_delete_vital(db, str(patient_id), str(vital_id))
    if not archived:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vital not found")
    return {"message": "Vital archived successfully"}


# -------------------------------------------------------------------
# Medical History (POST + HISTORY GET + SOFT DELETE)
# -------------------------------------------------------------------

@router.post("/{patient_id}/medical-history", response_model=MedicalHistoryResponse, status_code=status.HTTP_201_CREATED)
def create_medical_history(patient_id: UUID, entry: MedicalHistoryCreate, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return crud.add_medical_history(db, str(patient_id), entry)


@router.get("/{patient_id}/medical-history", response_model=list[MedicalHistoryResponse])
def get_medical_history(patient_id: UUID, include_deleted: bool = False, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return crud.list_medical_history(db, str(patient_id), include_deleted=include_deleted)


@router.delete("/{patient_id}/medical-history/{history_id}")
def archive_medical_history(patient_id: UUID, history_id: UUID, db: Session = Depends(get_db)):
    archived = crud.soft_delete_medical_history(db, str(patient_id), str(history_id))
    if not archived:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medical history entry not found")
    return {"message": "Medical history entry archived successfully"}


# -------------------------------------------------------------------
# Diagnoses (POST + HISTORY GET + SOFT DELETE)
# -------------------------------------------------------------------

@router.post("/{patient_id}/diagnoses", response_model=DiagnosisResponse, status_code=status.HTTP_201_CREATED)
def create_diagnosis(patient_id: UUID, diagnosis: DiagnosisCreate, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return crud.add_diagnosis(db, str(patient_id), diagnosis)


@router.get("/{patient_id}/diagnoses", response_model=list[DiagnosisResponse])
def get_diagnoses(patient_id: UUID, include_deleted: bool = False, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return crud.list_diagnoses(db, str(patient_id), include_deleted=include_deleted)


@router.delete("/{patient_id}/diagnoses/{diagnosis_id}")
def archive_diagnosis(patient_id: UUID, diagnosis_id: UUID, db: Session = Depends(get_db)):
    archived = crud.soft_delete_diagnosis(db, str(patient_id), str(diagnosis_id))
    if not archived:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diagnosis not found")
    return {"message": "Diagnosis archived successfully"}


# -------------------------------------------------------------------
# Lab Reports (POST + HISTORY GET + SOFT DELETE)
# -------------------------------------------------------------------

@router.post("/{patient_id}/lab-reports", response_model=LabReportResponse, status_code=status.HTTP_201_CREATED)
def create_lab_report(patient_id: UUID, report: LabReportCreate, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return crud.add_lab_report(db, str(patient_id), report)


@router.get("/{patient_id}/lab-reports", response_model=list[LabReportResponse])
def get_lab_reports(patient_id: UUID, include_deleted: bool = False, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return crud.list_lab_reports(db, str(patient_id), include_deleted=include_deleted)


@router.delete("/{patient_id}/lab-reports/{report_id}")
def archive_lab_report(patient_id: UUID, report_id: UUID, db: Session = Depends(get_db)):
    archived = crud.soft_delete_lab_report(db, str(patient_id), str(report_id))
    if not archived:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab report not found")
    return {"message": "Lab report archived successfully"}


# -------------------------------------------------------------------
# Timeline (single demo endpoint)
# -------------------------------------------------------------------

@router.get("/{patient_id}/timeline", response_model=PatientTimelineResponse)
def patient_timeline(patient_id: UUID, include_deleted: bool = False, db: Session = Depends(get_db)):
    patient = crud.get_patient_by_id(db, str(patient_id))
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")

    events = crud.get_patient_timeline(db, str(patient_id), include_deleted=include_deleted)
    return {"patient_id": patient_id, "events": events}
