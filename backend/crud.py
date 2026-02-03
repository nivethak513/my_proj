from datetime import datetime
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session

import models_orm
import schemas


# --------------------
# Patients
# --------------------

def create_patient(db: Session, patient: schemas.PatientCreate) -> models_orm.Patient:
    db_patient = models_orm.Patient(
        first_name=patient.first_name,
        last_name=patient.last_name,
        date_of_birth=patient.date_of_birth,
        gender=patient.gender,
        phone=patient.phone,
        email=str(patient.email) if patient.email else None,
    )
    db.add(db_patient)
    db.commit()
    db.refresh(db_patient)
    return db_patient


def get_patients(db: Session, skip: int = 0, limit: int = 10) -> list[models_orm.Patient]:
    return (
        db.query(models_orm.Patient)
        .filter(models_orm.Patient.is_deleted == False)
        .offset(skip)
        .limit(limit)
        .all()
    )


def get_patient_by_id(db: Session, patient_id: str) -> models_orm.Patient | None:
    pid = UUID(patient_id)
    return (
        db.query(models_orm.Patient)
        .filter(models_orm.Patient.id == pid, models_orm.Patient.is_deleted == False)
        .first()
    )


def update_patient(db: Session, patient_id: str, patient_data: schemas.PatientUpdate) -> models_orm.Patient | None:
    pid = UUID(patient_id)
    patient = (
        db.query(models_orm.Patient)
        .filter(models_orm.Patient.id == pid, models_orm.Patient.is_deleted == False)
        .first()
    )
    if not patient:
        return None

    for key, value in patient_data.model_dump(exclude_unset=True).items():
        setattr(patient, key, value)

    db.commit()
    db.refresh(patient)
    return patient


def soft_delete_patient(db: Session, patient_id: str) -> models_orm.Patient | None:
    pid = UUID(patient_id)
    patient = (
        db.query(models_orm.Patient)
        .filter(models_orm.Patient.id == pid, models_orm.Patient.is_deleted == False)
        .first()
    )
    if not patient:
        return None

    patient.is_deleted = True
    patient.deleted_at = datetime.utcnow()

    db.commit()
    db.refresh(patient)
    return patient


# --------------------
# Vitals
# --------------------

def add_vital(db: Session, patient_id: str, vital: schemas.VitalCreate) -> models_orm.Vital:
    pid = UUID(patient_id)
    db_vital = models_orm.Vital(
        patient_id=pid,
        type=vital.type,
        value=vital.value,
        measured_at=vital.measured_at,
    )
    db.add(db_vital)
    db.commit()
    db.refresh(db_vital)
    return db_vital


def list_vitals(db: Session, patient_id: str, include_deleted: bool = False) -> list[models_orm.Vital]:
    pid = UUID(patient_id)
    q = db.query(models_orm.Vital).filter(models_orm.Vital.patient_id == pid)
    if not include_deleted:
        q = q.filter(models_orm.Vital.is_deleted == False)
    return q.order_by(desc(models_orm.Vital.measured_at)).all()


def soft_delete_vital(db: Session, patient_id: str, vital_id: str) -> models_orm.Vital | None:
    pid = UUID(patient_id)
    vid = UUID(vital_id)

    vital = (
        db.query(models_orm.Vital)
        .filter(
            models_orm.Vital.id == vid,
            models_orm.Vital.patient_id == pid,
            models_orm.Vital.is_deleted == False,
        )
        .first()
    )
    if not vital:
        return None

    vital.is_deleted = True
    vital.deleted_at = datetime.utcnow()
    db.commit()
    db.refresh(vital)
    return vital


# --------------------
# Medical History
# --------------------

def add_medical_history(db: Session, patient_id: str, entry: schemas.MedicalHistoryCreate) -> models_orm.MedicalHistory:
    pid = UUID(patient_id)
    history = models_orm.MedicalHistory(
        patient_id=pid,
        category=entry.category,
        description=entry.description,
    )
    db.add(history)
    db.commit()
    db.refresh(history)
    return history


def list_medical_history(db: Session, patient_id: str, include_deleted: bool = False) -> list[models_orm.MedicalHistory]:
    pid = UUID(patient_id)
    q = db.query(models_orm.MedicalHistory).filter(models_orm.MedicalHistory.patient_id == pid)
    if not include_deleted:
        q = q.filter(models_orm.MedicalHistory.is_deleted == False)
    return q.order_by(desc(models_orm.MedicalHistory.recorded_at)).all()


def soft_delete_medical_history(db: Session, patient_id: str, history_id: str) -> models_orm.MedicalHistory | None:
    pid = UUID(patient_id)
    hid = UUID(history_id)

    entry = (
        db.query(models_orm.MedicalHistory)
        .filter(
            models_orm.MedicalHistory.id == hid,
            models_orm.MedicalHistory.patient_id == pid,
            models_orm.MedicalHistory.is_deleted == False,
        )
        .first()
    )
    if not entry:
        return None

    entry.is_deleted = True
    entry.deleted_at = datetime.utcnow()
    db.commit()
    db.refresh(entry)
    return entry


# --------------------
# Diagnoses
# --------------------

def add_diagnosis(db: Session, patient_id: str, diagnosis: schemas.DiagnosisCreate) -> models_orm.Diagnosis:
    pid = UUID(patient_id)
    diag = models_orm.Diagnosis(
        patient_id=pid,
        code=diagnosis.code,
        name=diagnosis.name,
        status=diagnosis.status,
        diagnosed_at=diagnosis.diagnosed_at,
        notes=diagnosis.notes,
    )
    db.add(diag)
    db.commit()
    db.refresh(diag)
    return diag


def list_diagnoses(db: Session, patient_id: str, include_deleted: bool = False) -> list[models_orm.Diagnosis]:
    pid = UUID(patient_id)
    q = db.query(models_orm.Diagnosis).filter(models_orm.Diagnosis.patient_id == pid)
    if not include_deleted:
        q = q.filter(models_orm.Diagnosis.is_deleted == False)
    # Use diagnosed_at if present; otherwise stable fallback on id
    return q.order_by(desc(models_orm.Diagnosis.diagnosed_at), desc(models_orm.Diagnosis.id)).all()


def soft_delete_diagnosis(db: Session, patient_id: str, diagnosis_id: str) -> models_orm.Diagnosis | None:
    pid = UUID(patient_id)
    did = UUID(diagnosis_id)

    diag = (
        db.query(models_orm.Diagnosis)
        .filter(
            models_orm.Diagnosis.id == did,
            models_orm.Diagnosis.patient_id == pid,
            models_orm.Diagnosis.is_deleted == False,
        )
        .first()
    )
    if not diag:
        return None

    diag.is_deleted = True
    diag.deleted_at = datetime.utcnow()
    db.commit()
    db.refresh(diag)
    return diag


# --------------------
# Lab Reports (metadata)
# --------------------

def add_lab_report(db: Session, patient_id: str, report: schemas.LabReportCreate) -> models_orm.LabReport:
    pid = UUID(patient_id)
    lab = models_orm.LabReport(
        patient_id=pid,
        report_type=report.report_type,
        file_name=report.file_name,
        file_url=report.file_url,
        content_type=report.content_type,
    )
    db.add(lab)
    db.commit()
    db.refresh(lab)
    return lab


def list_lab_reports(db: Session, patient_id: str, include_deleted: bool = False) -> list[models_orm.LabReport]:
    pid = UUID(patient_id)
    q = db.query(models_orm.LabReport).filter(models_orm.LabReport.patient_id == pid)
    if not include_deleted:
        q = q.filter(models_orm.LabReport.is_deleted == False)
    return q.order_by(desc(models_orm.LabReport.uploaded_at)).all()


def soft_delete_lab_report(db: Session, patient_id: str, report_id: str) -> models_orm.LabReport | None:
    pid = UUID(patient_id)
    rid = UUID(report_id)

    report = (
        db.query(models_orm.LabReport)
        .filter(
            models_orm.LabReport.id == rid,
            models_orm.LabReport.patient_id == pid,
            models_orm.LabReport.is_deleted == False,
        )
        .first()
    )
    if not report:
        return None

    report.is_deleted = True
    report.deleted_at = datetime.utcnow()
    db.commit()
    db.refresh(report)
    return report


# --------------------
# Timeline
# --------------------

def get_patient_timeline(db: Session, patient_id: str, include_deleted: bool = False) -> list[dict]:
    # Build using the list_* functions (so include_deleted works consistently)
    vitals = list_vitals(db, patient_id, include_deleted=include_deleted)
    history = list_medical_history(db, patient_id, include_deleted=include_deleted)
    diagnoses = list_diagnoses(db, patient_id, include_deleted=include_deleted)
    labs = list_lab_reports(db, patient_id, include_deleted=include_deleted)

    events: list[dict] = []

    for v in vitals:
        events.append({
            "event_type": "vital",
            "occurred_at": v.measured_at,
            "id": v.id,
            "is_deleted": v.is_deleted,
            "deleted_at": v.deleted_at,
            "data": {
                "type": v.type,
                "value": v.value,
                "measured_at": v.measured_at.isoformat(),
            },
        })

    for h in history:
        events.append({
            "event_type": "medical_history",
            "occurred_at": h.recorded_at,
            "id": h.id,
            "is_deleted": h.is_deleted,
            "deleted_at": h.deleted_at,
            "data": {
                "category": h.category,
                "description": h.description,
                "recorded_at": h.recorded_at.isoformat(),
            },
        })

    for d in diagnoses:
        occurred_at = d.diagnosed_at if d.diagnosed_at else datetime.utcnow()
        events.append({
            "event_type": "diagnosis",
            "occurred_at": occurred_at,
            "id": d.id,
            "is_deleted": d.is_deleted,
            "deleted_at": d.deleted_at,
            "data": {
                "code": d.code,
                "name": d.name,
                "status": d.status,
                "diagnosed_at": d.diagnosed_at.isoformat() if d.diagnosed_at else None,
                "notes": d.notes,
            },
        })

    for r in labs:
        events.append({
            "event_type": "lab_report",
            "occurred_at": r.uploaded_at,
            "id": r.id,
            "is_deleted": r.is_deleted,
            "deleted_at": r.deleted_at,
            "data": {
                "report_type": r.report_type,
                "file_name": r.file_name,
                "file_url": r.file_url,
                "content_type": r.content_type,
                "uploaded_at": r.uploaded_at.isoformat(),
            },
        })

    events.sort(key=lambda e: e["occurred_at"], reverse=True)
    return events
