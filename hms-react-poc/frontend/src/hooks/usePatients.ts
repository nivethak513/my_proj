'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Patient } from '@/types/api';

const PATIENTS_KEY = ['patients'] as const;

export function usePatients() {
  return useQuery({
    queryKey: PATIENTS_KEY,
    queryFn: () => api.get<Patient[]>('/api/v1/patients'),
  });
}

export function usePatient(id: string | null) {
  return useQuery({
    queryKey: [...PATIENTS_KEY, id],
    queryFn: () => api.get<Patient>(`/api/v1/patients/${id}`),
    enabled: !!id,
  });
}

export function useUpdatePatient(id: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Patient>) => api.put<Patient>(`/api/v1/patients/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PATIENTS_KEY });
      if (id) qc.invalidateQueries({ queryKey: [...PATIENTS_KEY, id] });
    },
  });
}
