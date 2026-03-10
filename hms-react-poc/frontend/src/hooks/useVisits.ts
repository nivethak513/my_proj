'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Visit } from '@/types/api';

const VISITS_KEY = ['visits'] as const;

export function useVisits() {
  return useQuery({
    queryKey: VISITS_KEY,
    queryFn: () => api.get<Visit[]>('/api/v1/visits'),
  });
}

export function useVisitsByPatient(patientId: string | null) {
  return useQuery({
    queryKey: [...VISITS_KEY, 'by-patient', patientId],
    queryFn: () => api.get<Visit[]>(`/api/v1/visits/by-patient/${patientId}`),
    enabled: !!patientId,
  });
}

export function useVisit(id: string | null) {
  return useQuery({
    queryKey: [...VISITS_KEY, id],
    queryFn: () => api.get<Visit>(`/api/v1/visits/${id}`),
    enabled: !!id,
  });
}
