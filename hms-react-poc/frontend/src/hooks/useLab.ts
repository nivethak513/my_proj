'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { LabOrder, LabResult } from '@/types/api';

const LAB_ORDERS_KEY = ['lab', 'orders'] as const;
const LAB_RESULTS_KEY = ['lab', 'results'] as const;

export function useLabOrders() {
  return useQuery({
    queryKey: LAB_ORDERS_KEY,
    queryFn: () => api.get<LabOrder[]>('/api/v1/laboratory/orders'),
  });
}

export function useLabOrdersByPatient(patientId: string | null) {
  return useQuery({
    queryKey: [...LAB_ORDERS_KEY, 'by-patient', patientId],
    queryFn: () => api.get<LabOrder[]>(`/api/v1/laboratory/orders/by-patient/${patientId}`),
    enabled: !!patientId,
  });
}

export function useLabResultsByOrder(orderId: string | null) {
  return useQuery({
    queryKey: [...LAB_RESULTS_KEY, 'by-order', orderId],
    queryFn: () => api.get<LabResult[]>(`/api/v1/laboratory/results/by-order/${orderId}`),
    enabled: !!orderId,
  });
}

export function useCreateLabResult(orderId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<LabResult>) =>
      api.post<LabResult>('/api/v1/laboratory/results', data),
    onSuccess: (_, __, context) => {
      qc.invalidateQueries({ queryKey: LAB_RESULTS_KEY });
      if (orderId) qc.invalidateQueries({ queryKey: [...LAB_RESULTS_KEY, 'by-order', orderId] });
    },
  });
}

export function useUpdateLabOrder(orderId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { status?: string }) =>
      api.put<LabOrder>(`/api/v1/laboratory/orders/${orderId}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LAB_ORDERS_KEY });
    },
  });
}
