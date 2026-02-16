import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { clinicalApi } from "@/api/modules";
import { toast } from "sonner";

// ── Clinical Notes ──────────────────────
export const useClinicalNotes = () =>
  useQuery({ queryKey: ["clinical_notes"], queryFn: () => clinicalApi.notes.list() });

export const useVisitClinicalNotes = (visitId?: string) =>
  useQuery({
    queryKey: ["clinical_notes", "visit", visitId],
    enabled: !!visitId,
    queryFn: () => clinicalApi.notes.byVisit(visitId!),
  });

export const useCreateClinicalNote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => clinicalApi.notes.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["clinical_notes"] }); toast.success("Note saved"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdateClinicalNote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: any) => clinicalApi.notes.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["clinical_notes"] }); toast.success("Note updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Vital Signs ─────────────────────────
export const useVitalSigns = () =>
  useQuery({ queryKey: ["vital_signs"], queryFn: () => clinicalApi.vitals.list() });

export const useVisitVitalSigns = (visitId?: string) =>
  useQuery({
    queryKey: ["vital_signs", "visit", visitId],
    enabled: !!visitId,
    queryFn: () => clinicalApi.vitals.byVisit(visitId!),
  });

export const useCreateVitalSign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => clinicalApi.vitals.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vital_signs"] }); toast.success("Vitals recorded"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Allergies ───────────────────────────
export const useAllergies = () =>
  useQuery({ queryKey: ["allergies"], queryFn: () => clinicalApi.allergies.list() });

export const usePatientAllergies = (patientId?: string) =>
  useQuery({
    queryKey: ["allergies", "patient", patientId],
    enabled: !!patientId,
    queryFn: () => clinicalApi.allergies.byPatient(patientId!),
  });

export const useCreateAllergy = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => clinicalApi.allergies.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["allergies"] }); toast.success("Allergy added"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdateAllergy = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: any) => clinicalApi.allergies.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["allergies"] }); toast.success("Allergy updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Patient-scoped queries by MRN (used by ClinicalPage) ──
export const usePatientNotes = (mrn?: string) =>
  useQuery({
    queryKey: ["clinical_notes", "mrn", mrn],
    enabled: !!mrn,
    queryFn: () => clinicalApi.notes.byMrn(mrn!),
  });

export const usePatientVitals = (mrn?: string) =>
  useQuery({
    queryKey: ["vital_signs", "mrn", mrn],
    enabled: !!mrn,
    queryFn: () => clinicalApi.vitals.byMrn(mrn!),
  });

// Patient medications / lab / radiology — thin wrappers using the other modules
import { medicationsApi } from "@/api/modules";
import { laboratoryApi } from "@/api/modules";
import { radiologyApi } from "@/api/modules";

export const usePatientMedications = (patientId?: string) =>
  useQuery({
    queryKey: ["medication_orders", "patient", patientId],
    enabled: !!patientId,
    queryFn: () => medicationsApi.orders.byPatient(patientId!),
  });

export const usePatientLabOrders = (patientId?: string) =>
  useQuery({
    queryKey: ["lab_orders", "patient", patientId],
    enabled: !!patientId,
    queryFn: () => laboratoryApi.orders.byPatient(patientId!),
  });

export const usePatientRadiologyOrders = (patientId?: string) =>
  useQuery({
    queryKey: ["radiology_orders", "patient", patientId],
    enabled: !!patientId,
    queryFn: () => radiologyApi.orders.byPatient(patientId!),
  });

// ── Type exports (used by ClinicalPage) ──
export type ClinicalNote = any;
export type LabOrder = any;
export type Allergy = any;
