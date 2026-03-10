'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { ClinicalNote, VitalSign, Allergy } from '@/types/api';

export function useClinicalNotesByVisit(visitId: string | null) {
  return useQuery({
    queryKey: ['clinical', 'notes', visitId],
    queryFn: () => api.get<ClinicalNote[]>(`/api/v1/clinical/notes/by-visit/${visitId}`),
    enabled: !!visitId,
  });
}

export function useClinicalNotesByMrn(mrn: string | null) {
  return useQuery({
    queryKey: ['clinical', 'notes', 'mrn', mrn],
    queryFn: () => api.get<ClinicalNote[]>(`/api/v1/clinical/notes/by-mrn/${mrn}`),
    enabled: !!mrn,
  });
}

export function useVitalsByMrn(mrn: string | null) {
  return useQuery({
    queryKey: ['clinical', 'vitals', mrn],
    queryFn: () => api.get<VitalSign[]>(`/api/v1/clinical/vitals/by-mrn/${mrn}`),
    enabled: !!mrn,
  });
}

export function useVitalsByVisit(visitId: string | null) {
  return useQuery({
    queryKey: ['clinical', 'vitals', 'visit', visitId],
    queryFn: () => api.get<VitalSign[]>(`/api/v1/clinical/vitals/by-visit/${visitId}`),
    enabled: !!visitId,
  });
}

export function useAllergiesByPatient(patientId: string | null) {
  return useQuery({
    queryKey: ['clinical', 'allergies', patientId],
    queryFn: () => api.get<Allergy[]>(`/api/v1/clinical/allergies/by-patient/${patientId}`),
    enabled: !!patientId,
  });
}
