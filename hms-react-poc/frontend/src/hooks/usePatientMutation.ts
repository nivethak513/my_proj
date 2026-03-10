'use client';

/**
 * Example mutation with React Query invalidation
 * Demonstrates optimistic updates and cache invalidation pattern
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Patient } from '@/types/api';

const PATIENTS_KEY = ['patients'] as const;

export function useUpdatePatientMutation(patientId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<Patient>) =>
      api.put<Patient>(`/api/v1/patients/${patientId}`, data),
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: [...PATIENTS_KEY, patientId] });
      const previous = queryClient.getQueryData([...PATIENTS_KEY, patientId]);
      queryClient.setQueryData([...PATIENTS_KEY, patientId], (old: Patient | undefined) =>
        old ? { ...old, ...newData } : old
      );
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData([...PATIENTS_KEY, patientId], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PATIENTS_KEY });
      if (patientId) {
        queryClient.invalidateQueries({ queryKey: [...PATIENTS_KEY, patientId] });
      }
    },
  });
}
