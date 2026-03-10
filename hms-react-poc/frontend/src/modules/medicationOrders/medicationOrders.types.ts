/**
 * Medication Orders module types - aligned with FastAPI MedicationOrderCreate, MedicationOrderUpdate, MedicationOrderOut
 */

export interface MedicationOrder {
  id: string;
  order_number: string;
  patient_id?: string;
  visit_id?: string;
  patient_name?: string;
  mrn?: string;
  medication: string;
  dose?: string;
  route?: string;
  frequency?: string;
  status: string;
  priority: string;
  ordered_by?: string;
  ordered_at?: string;
  allergy_checked?: boolean;
  interaction_checked?: boolean;
  created_at: string;
  updated_at: string;
}

export interface MedicationOrderCreate {
  order_number: string;
  patient_id?: string;
  visit_id?: string;
  patient_name?: string;
  mrn?: string;
  medication: string;
  dose?: string;
  route?: string;
  frequency?: string;
  status?: string;
  priority?: string;
  ordered_by?: string;
  ordered_at?: string;
  allergy_checked?: boolean;
  interaction_checked?: boolean;
}

export interface MedicationOrderUpdate {
  medication?: string;
  dose?: string;
  route?: string;
  frequency?: string;
  status?: string;
  priority?: string;
  allergy_checked?: boolean;
  interaction_checked?: boolean;
}

export const MEDICATION_ORDER_STATUSES = [
  'draft',
  'ordered',
  'verified',
  'dispensed',
  'administered',
  'completed',
  'discontinued',
  'held',
] as const;

export type MedicationOrderStatus = (typeof MEDICATION_ORDER_STATUSES)[number];
