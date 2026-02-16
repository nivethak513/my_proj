import type { UserPermissions, UserRole } from "@/types/users";

const mergeDeep = (base: any, override: any): any => {
  if (override === undefined || override === null) return base;
  if (typeof override !== "object" || Array.isArray(override)) return override;
  if (typeof base !== "object" || base === null || Array.isArray(base)) return override;
  const out: any = { ...base };
  for (const k of Object.keys(override)) out[k] = mergeDeep(base[k], override[k]);
  return out;
};

const adminPermissions: UserPermissions = {
  dashboard: { canView: true, canExport: true, canAddMetricCard: true, canEditMetricCard: true, canDeleteMetricCard: true, canAddChartCard: true, canEditChartCard: true, canDeleteChartCard: true },
  patients: { canView: true, canCreate: true, canEdit: true, canDelete: true, canExport: true, canImport: true, canViewHistory: true },
  visits: { canView: true, canCreate: true, canEdit: true, canDelete: true, canAdmit: true, canDischarge: true, canTransfer: true },
  clinical: { canView: true, canCreate: true, canEdit: true, canDelete: true, canSign: true, canAmend: true },
  medications: { canView: true, canCreate: true, canEdit: true, canDelete: true, canAdminister: true, canVerify: true },
  laboratory: { canView: true, canCreate: true, canEdit: true, canDelete: true, canCollectSamples: true, canVerifyResults: true, canViewCritical: true },
  radiology: { canView: true, canCreate: true, canEdit: true, canDelete: true, canReport: true, canVerifyReport: true, canViewCritical: true },
  billing: { canView: true, canCreate: true, canEdit: true, canDelete: true, canProcessPayments: true, canManageClaims: true, canExport: true },
  queue: { canView: true, canCreate: true, canEdit: true, canDelete: true, canCallNext: true, canManageCounters: true },
  appointments: { canView: true, canCreate: true, canEdit: true, canDelete: true, canConfirm: true, canCancel: true },
  hospitals: { canView: true, canCreate: true, canEdit: true, canDelete: true },
  departments: { canView: true, canCreate: true, canEdit: true, canDelete: true },
  wards: { canView: true, canCreate: true, canEdit: true, canDelete: true },
  beds: { canView: true, canCreate: true, canEdit: true, canDelete: true, canAssign: true },
  users: { canView: true, canCreate: true, canEdit: true, canDelete: true, canManageRoles: true },
  labels: { canView: true, canCreate: true, canEdit: true, canDelete: true, canPrint: true },
  printers: { canView: true, canAddPrinter: true, canEditPrinter: true, canDeletePrinter: true, canManageJobs: true, canConfigurePrintServer: true },
  settings: { canView: true, canEditGeneralSettings: true, canEditNotifications: true, canEditDateTimeFormat: true },
  auditLogs: { canView: true, canExport: true },
};

const readOnlyOverrides = {
  dashboard: { canExport: false, canAddMetricCard: false, canEditMetricCard: false, canDeleteMetricCard: false, canAddChartCard: false, canEditChartCard: false, canDeleteChartCard: false },
  patients: { canCreate: false, canEdit: false, canDelete: false, canExport: false, canImport: false },
  visits: { canCreate: false, canEdit: false, canDelete: false, canAdmit: false, canDischarge: false, canTransfer: false },
  clinical: { canCreate: false, canEdit: false, canDelete: false, canSign: false, canAmend: false },
  medications: { canCreate: false, canEdit: false, canDelete: false, canAdminister: false, canVerify: false },
  laboratory: { canCreate: false, canEdit: false, canDelete: false, canCollectSamples: false, canVerifyResults: false },
  radiology: { canCreate: false, canEdit: false, canDelete: false, canReport: false, canVerifyReport: false },
  billing: { canView: false, canCreate: false, canEdit: false, canDelete: false, canProcessPayments: false, canManageClaims: false, canExport: false },
  queue: { canCreate: false, canEdit: false, canDelete: false, canCallNext: false, canManageCounters: false },
  appointments: { canCreate: false, canEdit: false, canDelete: false, canConfirm: false, canCancel: false },
  hospitals: { canCreate: false, canEdit: false, canDelete: false },
  departments: { canCreate: false, canEdit: false, canDelete: false },
  wards: { canCreate: false, canEdit: false, canDelete: false },
  beds: { canCreate: false, canEdit: false, canDelete: false, canAssign: false },
  users: { canView: false, canCreate: false, canEdit: false, canDelete: false, canManageRoles: false },
  labels: { canCreate: false, canEdit: false, canDelete: false, canPrint: false },
  printers: { canAddPrinter: false, canEditPrinter: false, canDeletePrinter: false, canManageJobs: false, canConfigurePrintServer: false },
  settings: { canView: false, canEditGeneralSettings: false, canEditNotifications: false, canEditDateTimeFormat: false },
  auditLogs: { canExport: false },
};

const roleOverrides: Record<UserRole, any> = {
  Admin: {},
  LabManager: {
    users: { canCreate: false, canEdit: false, canDelete: false, canManageRoles: false },
    hospitals: { canCreate: false, canEdit: false, canDelete: false },
    departments: { canCreate: false, canEdit: false, canDelete: false },
  },
  DataManager: {
    users: { canCreate: false, canEdit: false, canDelete: false, canManageRoles: false },
    labels: { canDelete: false },
    printers: { canAddPrinter: false, canEditPrinter: false, canDeletePrinter: false, canConfigurePrintServer: false },
  },
  SampleManager: {
    users: { canView: false, canCreate: false, canEdit: false, canDelete: false, canManageRoles: false },
    settings: { canView: false },
  },
  LabTechnician: mergeDeep(readOnlyOverrides, {
    laboratory: { canCreate: true, canEdit: true, canCollectSamples: true, canVerifyResults: true, canViewCritical: true },
    patients: { canView: true },
    visits: { canView: true },
  }),
  Doctor: mergeDeep(readOnlyOverrides, {
    patients: { canCreate: true, canEdit: true, canViewHistory: true },
    visits: { canCreate: true, canEdit: true, canAdmit: true, canDischarge: true, canTransfer: true },
    clinical: { canCreate: true, canEdit: true, canSign: true, canAmend: true },
    medications: { canCreate: true, canEdit: true, canVerify: true },
    laboratory: { canCreate: true, canViewCritical: true },
    radiology: { canCreate: true, canViewCritical: true },
    appointments: { canCreate: true, canEdit: true, canConfirm: true, canCancel: true },
  }),
  Nurse: mergeDeep(readOnlyOverrides, {
    patients: { canEdit: true, canViewHistory: true },
    visits: { canEdit: true },
    clinical: { canCreate: true, canEdit: true },
    medications: { canAdminister: true },
    laboratory: { canCollectSamples: true },
    queue: { canCallNext: true },
  }),
  Billing: mergeDeep(readOnlyOverrides, {
    billing: { canView: true, canCreate: true, canEdit: true, canDelete: true, canProcessPayments: true, canManageClaims: true, canExport: true },
    patients: { canView: true },
    visits: { canView: true },
  }),
  Radiologist: mergeDeep(readOnlyOverrides, {
    radiology: { canCreate: true, canEdit: true, canReport: true, canVerifyReport: true, canViewCritical: true },
    patients: { canView: true },
    visits: { canView: true },
  }),
  Pharmacist: mergeDeep(readOnlyOverrides, {
    medications: { canCreate: true, canEdit: true, canVerify: true },
    patients: { canView: true },
    visits: { canView: true },
  }),
  VisitingScientist: readOnlyOverrides,
  ReadOnly: readOnlyOverrides,
};

export const createDefaultPermissions = (role: UserRole): UserPermissions => {
  return mergeDeep(adminPermissions, roleOverrides[role] || readOnlyOverrides) as UserPermissions;
};

export const normalizeUserPermissions = (
  role: UserRole | string | null | undefined,
  storedPermissions?: UserPermissions | null,
): UserPermissions => {
  const normalizedRole = ((role || "ReadOnly") as string) as UserRole;
  const defaults = createDefaultPermissions(normalizedRole in roleOverrides ? normalizedRole : "ReadOnly");
  if (!storedPermissions) return defaults;
  if (String(normalizedRole).toLowerCase() === "admin") return defaults;
  return mergeDeep(defaults, storedPermissions) as UserPermissions;
};

export const isUserAdmin = (role: string | undefined | null): boolean => String(role || "").toLowerCase() === "admin";

export const roleDisplayMap: Record<UserRole, string> = {
  Admin: "Admin",
  LabManager: "Lab Manager",
  DataManager: "Data Manager",
  SampleManager: "Sample Manager",
  LabTechnician: "Lab Technician",
  VisitingScientist: "Visiting Scientist",
  Nurse: "Nurse",
  Doctor: "Doctor",
  Billing: "Billing",
  Radiologist: "Radiologist",
  Pharmacist: "Pharmacist",
  ReadOnly: "Read Only",
};

export const roleOptions: UserRole[] = [
  "Admin",
  "LabManager",
  "DataManager",
  "SampleManager",
  "LabTechnician",
  "VisitingScientist",
  "Nurse",
  "Doctor",
  "Billing",
  "Radiologist",
  "Pharmacist",
  "ReadOnly",
];
