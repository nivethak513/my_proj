/**
 * Visits API - uses existing api client
 */

import { api } from '@/lib/api-client';
import type { Visit, VisitCreate, VisitUpdate } from './visits.types';

const BASE = '/api/v1/visits';

export const visitsApi = {
  list: () => api.get<Visit[]>(BASE),
  getById: (id: string) => api.get<Visit>(`${BASE}/${id}`),
  listByPatient: (patientId: string) => api.get<Visit[]>(`${BASE}/by-patient/${patientId}`),
  create: (data: VisitCreate) => api.post<Visit>(BASE, data),
  update: (id: string, data: VisitUpdate) => api.put<Visit>(`${BASE}/${id}`, data),
  updateStatus: (id: string, status: string) => api.put<Visit>(`${BASE}/${id}`, { status }),
  delete: (id: string) => api.delete<{ message: string }>(`${BASE}/${id}`),
};
