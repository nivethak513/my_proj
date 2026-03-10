'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { visitsApi } from './visits.api';
import type { Visit, VisitCreate, VisitUpdate } from './visits.types';

export const VISITS_QUERY_KEY = ['visits'] as const;

export function useVisits() {
  return useQuery({
    queryKey: VISITS_QUERY_KEY,
    queryFn: () => visitsApi.list(),
  });
}

export function useVisit(id: string | null) {
  return useQuery({
    queryKey: [...VISITS_QUERY_KEY, id],
    queryFn: () => visitsApi.getById(id!),
    enabled: !!id,
  });
}

export function useVisitsByPatient(patientId: string | null) {
  return useQuery({
    queryKey: [...VISITS_QUERY_KEY, 'by-patient', patientId],
    queryFn: () => visitsApi.listByPatient(patientId!),
    enabled: !!patientId,
  });
}

export function useCreateVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: VisitCreate) => visitsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VISITS_QUERY_KEY });
    },
  });
}

export function useUpdateVisit(id: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: VisitUpdate) => visitsApi.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VISITS_QUERY_KEY });
      if (id) queryClient.invalidateQueries({ queryKey: [...VISITS_QUERY_KEY, id] });
    },
  });
}

export function useUpdateVisitStatus(id: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: string) => visitsApi.updateStatus(id!, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VISITS_QUERY_KEY });
      if (id) queryClient.invalidateQueries({ queryKey: [...VISITS_QUERY_KEY, id] });
    },
  });
}
