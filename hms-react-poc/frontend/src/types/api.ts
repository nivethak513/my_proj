/**
 * API types aligned with FastAPI backend schemas
 */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface UserInfo {
  id: string;
  user_id?: string;
  email: string;
  name: string;
  role?: string;
  status: string;
  employee_id?: string;
  hospital_ids?: string[];
  department_ids?: string[];
  permissions?: Record<string, unknown>;
  avatar_url?: string;
  display_name?: string;
}

export interface Patient {
  id: string;
  mrn: string;
  barcode?: string;
  name: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  date_of_birth?: string;
  age?: number;
  gender?: string;
  phone?: string;
  email?: string;
  blood_group?: string;
  address?: string;
  street_address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  emergency_contact?: string;
  next_of_kin_name?: string;
  next_of_kin_relationship?: string;
  insurance_id?: string;
  status: string;
  department?: string;
  last_visit?: string;
  created_at: string;
  updated_at: string;
}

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

export interface LabOrder {
  id: string;
  order_number: string;
  patient_id?: string;
  visit_id?: string;
  patient_name?: string;
  mrn?: string;
  test_name: string;
  category?: string;
  sample_id?: string;
  status: string;
  priority: string;
  ordered_by?: string;
  ordered_at?: string;
  is_critical?: boolean;
  created_at: string;
  updated_at: string;
}

export interface LabResult {
  id: string;
  lab_order_id?: string;
  parameter: string;
  value?: string;
  unit?: string;
  reference_range?: string;
  interpretation?: string;
  created_at: string;
}

export interface ClinicalNote {
  id: string;
  visit_id?: string;
  visit_number?: string;
  patient_name?: string;
  mrn?: string;
  note_type: string;
  title: string;
  content?: string;
  author: string;
  author_role?: string;
  status: string;
  note_date?: string;
  department?: string;
  created_at: string;
  updated_at: string;
}

export interface VitalSign {
  id: string;
  visit_id?: string;
  patient_name?: string;
  mrn?: string;
  recorded_at?: string;
  temperature?: number;
  pulse?: number;
  bp_systolic?: number;
  bp_diastolic?: number;
  spo2?: number;
  respiratory_rate?: number;
  recorded_by?: string;
  created_at: string;
}

export interface Allergy {
  id: string;
  patient_id?: string;
  allergen: string;
  allergy_type?: string;
  severity?: string;
  reaction?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  total_patients: number;
  active_visits: number;
  queue_tokens: number;
  lab_orders: number;
  pending_bills: number;
}

export interface RecentActivity {
  id: string;
  timestamp: string;
  action: string;
  model_name?: string;
  object_repr?: string;
  user_email?: string;
}
