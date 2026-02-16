export interface UserPermissions {
  dashboard: {
    canView: boolean;
    canExport: boolean;
    canAddMetricCard: boolean;
    canEditMetricCard: boolean;
    canDeleteMetricCard: boolean;
    canAddChartCard: boolean;
    canEditChartCard: boolean;
    canDeleteChartCard: boolean;
  };
  patients: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canExport: boolean;
    canImport: boolean;
    canViewHistory: boolean;
  };
  visits: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canAdmit: boolean;
    canDischarge: boolean;
    canTransfer: boolean;
  };
  clinical: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canSign: boolean;
    canAmend: boolean;
  };
  medications: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canAdminister: boolean;
    canVerify: boolean;
  };
  laboratory: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canCollectSamples: boolean;
    canVerifyResults: boolean;
    canViewCritical: boolean;
  };
  radiology: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canReport: boolean;
    canVerifyReport: boolean;
    canViewCritical: boolean;
  };
  billing: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canProcessPayments: boolean;
    canManageClaims: boolean;
    canExport: boolean;
  };
  queue: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canCallNext: boolean;
    canManageCounters: boolean;
  };
  appointments: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canConfirm: boolean;
    canCancel: boolean;
  };
  hospitals: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
  };
  departments: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
  };
  wards: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
  };
  beds: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canAssign: boolean;
  };
  users: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canManageRoles: boolean;
  };
  labels: {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canPrint: boolean;
  };
  printers: {
    canView: boolean;
    canAddPrinter: boolean;
    canEditPrinter: boolean;
    canDeletePrinter: boolean;
    canManageJobs: boolean;
    canConfigurePrintServer: boolean;
  };
  settings: {
    canView: boolean;
    canEditGeneralSettings: boolean;
    canEditNotifications: boolean;
    canEditDateTimeFormat: boolean;
  };
  auditLogs: {
    canView: boolean;
    canExport: boolean;
  };
}

export type UserRole =
  | "Admin"
  | "ReadOnly"
  | "LabManager"
  | "LabTechnician"
  | "VisitingScientist"
  | "DataManager"
  | "SampleManager"
  | "Nurse"
  | "Doctor"
  | "Billing"
  | "Radiologist"
  | "Pharmacist";

export type UserStatus = "Active" | "Inactive";

export interface User {
  id: string;
  user_id?: string | null;
  employee_id?: string | null;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  permissions: UserPermissions;
  projectIds?: string[];
  hospital_ids?: string[];
  department_ids?: string[];
  allowedFields?: string[];
  allowedFieldChoices?: Record<string, string[]>;
  created_at?: string;
  updated_at?: string;
  created_by?: string | null;
  modified_by?: string | null;
  last_sign_in_at?: string | null;
  email_confirmed_at?: string | null;
}

export interface UserExtraState {
  projectIds?: string[];
  permissions?: UserPermissions;
  allowedFields?: string[];
  allowedFieldChoices?: Record<string, string[]>;
}
