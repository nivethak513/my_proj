'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { medicationOrdersApi } from './medicationOrders.api';
import type { MedicationOrderCreate, MedicationOrderUpdate } from './medicationOrders.types';

export const MEDICATION_ORDERS_QUERY_KEY = ['medication-orders'] as const;

export function useMedicationOrders() {
  return useQuery({
    queryKey: MEDICATION_ORDERS_QUERY_KEY,
    queryFn: () => medicationOrdersApi.list(),
  });
}

export function useMedicationOrdersByPatient(patientId: string | null) {
  return useQuery({
    queryKey: [...MEDICATION_ORDERS_QUERY_KEY, 'by-patient', patientId],
    queryFn: () => medicationOrdersApi.listByPatient(patientId!),
    enabled: !!patientId,
  });
}

export function useCreateMedicationOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: MedicationOrderCreate) => medicationOrdersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MEDICATION_ORDERS_QUERY_KEY });
    },
  });
}

export function useUpdateMedicationOrder(id: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: MedicationOrderUpdate) => medicationOrdersApi.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MEDICATION_ORDERS_QUERY_KEY });
    },
  });
}
