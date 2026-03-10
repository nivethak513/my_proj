/**
 * Appointments module types - aligned with FastAPI AppointmentCreate, AppointmentUpdate, AppointmentOut
 */

export interface Appointment {
  id: string;
  patient_name?: string;
  patient_id?: string;
  department?: string;
  doctor?: string;
  appointment_time: string;
  appointment_date: string;
  duration?: string;
  status: string;
  reason?: string;
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreate {
  patient_name?: string;
  patient_id?: string;
  department?: string;
  doctor?: string;
  appointment_time: string;
  appointment_date: string;
  duration?: string;
  status?: string;
  reason?: string;
}

export interface AppointmentUpdate {
  patient_name?: string;
  patient_id?: string;
  department?: string;
  doctor?: string;
  appointment_time?: string;
  appointment_date?: string;
  duration?: string;
  status?: string;
  reason?: string;
}

export const APPOINTMENT_STATUSES = ['scheduled', 'completed', 'cancelled', 'no_show', 'blocked'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
