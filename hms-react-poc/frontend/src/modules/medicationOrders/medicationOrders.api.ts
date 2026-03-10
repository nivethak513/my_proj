/**
 * Medication Orders API - uses existing api client
 * Note: Backend does not expose DELETE for medication orders
 */

import { api } from '@/lib/api-client';
import type { MedicationOrder, MedicationOrderCreate, MedicationOrderUpdate } from './medicationOrders.types';

const BASE = '/api/v1/medications/orders';

export const medicationOrdersApi = {
  list: () => api.get<MedicationOrder[]>(BASE),
  listByPatient: (patientId: string) => api.get<MedicationOrder[]>(`${BASE}/by-patient/${patientId}`),
  create: (data: MedicationOrderCreate) => api.post<MedicationOrder>(BASE, data),
  update: (id: string, data: MedicationOrderUpdate) => api.put<MedicationOrder>(`${BASE}/${id}`, data),
};
