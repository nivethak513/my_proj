/**
 * Appointments API - uses existing api client
 */

import { api } from '@/lib/api-client';
import type { Appointment, AppointmentCreate, AppointmentUpdate } from './appointments.types';

const BASE = '/api/v1/appointments';

export const appointmentsApi = {
  list: () => api.get<Appointment[]>(BASE),
  create: (data: AppointmentCreate) => api.post<Appointment>(BASE, data),
  update: (id: string, data: AppointmentUpdate) => api.put<Appointment>(`${BASE}/${id}`, data),
  cancel: (id: string) => api.put<Appointment>(`${BASE}/${id}`, { status: 'cancelled' }),
};
