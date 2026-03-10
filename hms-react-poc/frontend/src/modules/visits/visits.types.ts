/**
 * Visits module types - aligned with FastAPI VisitCreate, VisitUpdate, VisitOut
 */

export interface Visit {
  id: string;
  visit_number: string;
  patient_id?: string;
  patient_name?: string;
  mrn?: string;
  visit_type: string;
  status: string;
  department?: string;
  doctor?: string;
  visit_date?: string;
  ward?: string;
  bed?: string;
  payment_type?: string;
  created_at: string;
  updated_at: string;
}

export interface VisitCreate {
  visit_number: string;
  patient_id?: string;
  patient_name?: string;
  mrn?: string;
  visit_type: string;
  status?: string;
  department?: string;
  doctor?: string;
  visit_date?: string;
  ward?: string;
  bed?: string;
  payment_type?: string;
}

export interface VisitUpdate {
  patient_name?: string;
  mrn?: string;
  visit_type?: string;
  status?: string;
  department?: string;
  doctor?: string;
  visit_date?: string;
  ward?: string;
  bed?: string;
  payment_type?: string;
}

export const VISIT_TYPES = ['opd', 'ipd', 'emergency', 'day_care'] as const;
export type VisitType = (typeof VISIT_TYPES)[number];

export const VISIT_STATUSES = ['open', 'in_progress', 'completed', 'closed', 'cancelled'] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];
