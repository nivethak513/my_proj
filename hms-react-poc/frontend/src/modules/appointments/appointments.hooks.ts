'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { appointmentsApi } from './appointments.api';
import type { AppointmentCreate, AppointmentUpdate } from './appointments.types';

export const APPOINTMENTS_QUERY_KEY = ['appointments'] as const;

export function useAppointments() {
  return useQuery({
    queryKey: APPOINTMENTS_QUERY_KEY,
    queryFn: () => appointmentsApi.list(),
  });
}

export function useAppointmentsByPatient(patientId: string | null) {
  return useQuery({
    queryKey: [...APPOINTMENTS_QUERY_KEY, 'by-patient', patientId],
    queryFn: async () => {
      const all = await appointmentsApi.list();
      return all.filter((a) => a.patient_id === patientId);
    },
    enabled: !!patientId,
  });
}

export function useCreateAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: AppointmentCreate) => appointmentsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: APPOINTMENTS_QUERY_KEY });
    },
  });
}

export function useUpdateAppointment(id: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: AppointmentUpdate) => appointmentsApi.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: APPOINTMENTS_QUERY_KEY });
    },
  });
}

export function useCancelAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => appointmentsApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: APPOINTMENTS_QUERY_KEY });
    },
  });
}
