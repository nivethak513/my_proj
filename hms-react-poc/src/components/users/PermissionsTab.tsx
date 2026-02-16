import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { User, UserPermissions, UserRole } from "@/types/users";
import { Label } from "@/components/ui/label";
import { normalizeUserPermissions, roleDisplayMap, roleOptions } from "@/utils/users/userPermissions";
import { infrastructureApi } from "@/api/modules";

interface HospitalOption {
  id: string;
  name: string;
  code: string | null;
  hospital_slug: string;
}

interface PermissionsTabProps {
  user: User;
  onUpdate: (updatedUser: User) => void;
  readOnly?: boolean;
}

type PermissionDescriptor = { key: string; label: string };

type PermissionModule = {
  key: keyof UserPermissions;
  title: string;
  permissions: PermissionDescriptor[];
};

const permissionModules: PermissionModule[] = [
  {
    key: "dashboard",
    title: "Dashboard",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canExport", label: "Export" },
      { key: "canAddMetricCard", label: "Add Metric Card" },
      { key: "canEditMetricCard", label: "Edit Metric Card" },
      { key: "canDeleteMetricCard", label: "Delete Metric Card" },
      { key: "canAddChartCard", label: "Add Chart Card" },
      { key: "canEditChartCard", label: "Edit Chart Card" },
      { key: "canDeleteChartCard", label: "Delete Chart Card" },
    ],
  },
  {
    key: "patients",
    title: "Patients",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canExport", label: "Export" },
      { key: "canImport", label: "Import" },
      { key: "canViewHistory", label: "View History" },
    ],
  },
  {
    key: "visits",
    title: "Visits & ADT",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canAdmit", label: "Admit" },
      { key: "canDischarge", label: "Discharge" },
      { key: "canTransfer", label: "Transfer" },
    ],
  },
  {
    key: "clinical",
    title: "Clinical",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canSign", label: "Sign" },
      { key: "canAmend", label: "Amend" },
    ],
  },
  {
    key: "medications",
    title: "Medications",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canAdminister", label: "Administer" },
      { key: "canVerify", label: "Verify" },
    ],
  },
  {
    key: "laboratory",
    title: "Laboratory",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canCollectSamples", label: "Collect Samples" },
      { key: "canVerifyResults", label: "Verify Results" },
      { key: "canViewCritical", label: "View Critical" },
    ],
  },
  {
    key: "radiology",
    title: "Radiology",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canReport", label: "Report" },
      { key: "canVerifyReport", label: "Verify Report" },
      { key: "canViewCritical", label: "View Critical" },
    ],
  },
  {
    key: "billing",
    title: "Billing",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canProcessPayments", label: "Process Payments" },
      { key: "canManageClaims", label: "Manage Claims" },
      { key: "canExport", label: "Export" },
    ],
  },
  {
    key: "queue",
    title: "Queue / Tokens",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canCallNext", label: "Call Next" },
      { key: "canManageCounters", label: "Manage Counters" },
    ],
  },
  {
    key: "appointments",
    title: "Appointments",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canConfirm", label: "Confirm" },
      { key: "canCancel", label: "Cancel" },
    ],
  },
  {
    key: "hospitals",
    title: "Hospitals",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
    ],
  },
  {
    key: "departments",
    title: "Departments",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
    ],
  },
  {
    key: "wards",
    title: "Wards",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
    ],
  },
  {
    key: "beds",
    title: "Beds",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canAssign", label: "Assign" },
    ],
  },
  {
    key: "users",
    title: "Users & Roles",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canManageRoles", label: "Manage Roles" },
    ],
  },
  {
    key: "labels",
    title: "Labels",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canCreate", label: "Create" },
      { key: "canEdit", label: "Edit" },
      { key: "canDelete", label: "Delete" },
      { key: "canPrint", label: "Print" },
    ],
  },
  {
    key: "printers",
    title: "Printers",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canAddPrinter", label: "Add Printer" },
      { key: "canEditPrinter", label: "Edit Printer" },
      { key: "canDeletePrinter", label: "Delete Printer" },
      { key: "canManageJobs", label: "Manage Jobs" },
      { key: "canConfigurePrintServer", label: "Configure Print Server" },
    ],
  },
  {
    key: "settings",
    title: "Settings",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canEditGeneralSettings", label: "Edit App Settings" },
      { key: "canEditNotifications", label: "Edit Notifications" },
      { key: "canEditDateTimeFormat", label: "Edit Date & Time" },
    ],
  },
  {
    key: "auditLogs",
    title: "Audit Logs",
    permissions: [
      { key: "canView", label: "View" },
      { key: "canExport", label: "Export" },
    ],
  },
];

const checkedValue = (value: unknown) => value === true || value === "true" || value === 1 || value === "1";

const PermissionsTab = ({ user, onUpdate, readOnly = false }: PermissionsTabProps) => {
  const [permissions, setPermissions] = useState<UserPermissions>(
    normalizeUserPermissions(user.role || "ReadOnly", user.permissions)
  );
  const [selectedHospitalIds, setSelectedHospitalIds] = useState<string[]>(
    user.hospital_ids || []
  );

  const { data: hospitals = [] } = useQuery<HospitalOption[]>({
    queryKey: ["hospitals-list"],
    queryFn: async () => {
      const data = await infrastructureApi.hospitals.list();
      return (data || []) as HospitalOption[];
    },
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    setPermissions(normalizeUserPermissions(user.role || "ReadOnly", user.permissions));
  }, [user.permissions, user.role]);

  useEffect(() => {
    setSelectedHospitalIds(user.hospital_ids || []);
  }, [user.hospital_ids]);

  const handleRoleChange = (newRole: UserRole) => {
    if (readOnly) return;
    const defaults = normalizeUserPermissions(newRole, null);
    setPermissions(defaults);
    onUpdate({ ...user, role: newRole, permissions: defaults });
  };

  const handleHospitalToggle = (hospitalId: string) => {
    if (readOnly) return;
    const next = selectedHospitalIds.includes(hospitalId)
      ? selectedHospitalIds.filter((id) => id !== hospitalId)
      : [...selectedHospitalIds, hospitalId];
    setSelectedHospitalIds(next);
    onUpdate({ ...user, hospital_ids: next });
  };

  const handleSelectAllHospitals = () => {
    if (readOnly) return;
    const allSelected = hospitals.length > 0 && hospitals.every((h) => selectedHospitalIds.includes(h.id));
    const next = allSelected ? [] : hospitals.map((h) => h.id);
    setSelectedHospitalIds(next);
    onUpdate({ ...user, hospital_ids: next });
  };

  const handlePermissionChange = (moduleKey: keyof UserPermissions, permissionKey: string, value: boolean) => {
    if (readOnly) return;

    const updatedPermissions: UserPermissions = {
      ...permissions,
      [moduleKey]: {
        ...(permissions[moduleKey] as any),
        [permissionKey]: value,
      },
    };

    setPermissions(updatedPermissions);
    onUpdate({ ...user, permissions: updatedPermissions });
  };

  const handleToggleAllModule = (module: PermissionModule) => {
    if (readOnly) return;

    const currentValues = permissions[module.key] as Record<string, boolean>;
    const allSelected = module.permissions.every((p) => checkedValue(currentValues[p.key]));

    const nextModuleValues: Record<string, boolean> = { ...currentValues };
    for (const p of module.permissions) {
      nextModuleValues[p.key] = !allSelected;
    }

    const updatedPermissions: UserPermissions = {
      ...permissions,
      [module.key]: nextModuleValues as any,
    };

    setPermissions(updatedPermissions);
    onUpdate({ ...user, permissions: updatedPermissions });
  };

  const activeModulesCount = useMemo(
    () =>
      permissionModules.filter((m) => {
        const currentValues = permissions[m.key] as Record<string, boolean>;
        return m.permissions.some((p) => checkedValue(currentValues[p.key]));
      }).length,
    [permissions]
  );

  return (
    <div className="space-y-6 text-[11px]">
      {readOnly ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-[11px] text-yellow-800">
            <strong>Read-only mode:</strong> You do not have permission to edit user permissions.
          </p>
        </div>
      ) : null}

      <div className="border border-gray-200 rounded-lg p-4">
        <Label className="mb-3 text-gray-900 uppercase tracking-tight text-[11px]">User Role</Label>
        <div className="space-y-1">
          {roleOptions.map((role) => (
            <label key={role} className="flex items-center cursor-pointer group py-0.5">
              <input
                type="radio"
                name="role"
                value={role}
                checked={user.role === role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                disabled={readOnly}
                className="mr-2 h-3 w-3 border-gray-300 accent-[#0d9488] cursor-pointer"
              />
              <span className={`text-[11px] ${readOnly ? "text-foreground/40" : "text-foreground/70 group-hover:text-foreground/90"}`}>
                {roleDisplayMap[role]}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <Label className="text-gray-900 uppercase tracking-tight text-[11px]">Hospital Permissions</Label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hospitals.length > 0 && hospitals.every((h) => selectedHospitalIds.includes(h.id))}
              onChange={handleSelectAllHospitals}
              disabled={readOnly}
              className="h-3.5 w-3.5 rounded border-gray-300 accent-primary"
            />
            <span className="text-[11px] text-muted-foreground">Select All</span>
          </label>
        </div>
        <p className="text-[11px] text-muted-foreground mb-3">
          Select the hospitals this user is allowed to access.
        </p>
        <div className="overflow-auto border border-gray-200 rounded max-h-[240px]">
          {hospitals.length === 0 ? (
            <div className="p-3 text-[11px] text-muted-foreground text-center">No hospitals found.</div>
          ) : (
            <table className="w-full text-[11px]">
              <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                <tr>
                  <th className="text-left px-3 py-2 font-semibold text-gray-700 whitespace-nowrap">Hospital Name</th>
                  <th className="text-left px-3 py-2 font-semibold text-gray-700 whitespace-nowrap">Code</th>
                  <th className="text-left px-3 py-2 font-semibold text-gray-700 whitespace-nowrap">Hospital ID</th>
                </tr>
              </thead>
              <tbody>
                {hospitals.map((hospital) => (
                  <tr
                    key={hospital.id}
                    className={`border-b border-gray-100 align-top transition-colors ${hospitals.indexOf(hospital) % 2 === 0 ? "bg-white" : "bg-[#f8fafc]"} hover:bg-[#e3f4f3]`}
                  >
                    <td className="px-3 py-2">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedHospitalIds.includes(hospital.id)}
                          onChange={() => handleHospitalToggle(hospital.id)}
                          disabled={readOnly}
                          className="h-3.5 w-3.5 rounded border-gray-300 accent-primary"
                        />
                        <span className="text-[11px] text-foreground/80 font-medium">{hospital.name}</span>
                      </label>
                    </td>
                    <td className="px-3 py-2 text-[11px] text-muted-foreground">
                      {hospital.code || "-"}
                    </td>
                    <td className="px-3 py-2 text-[10px] text-muted-foreground font-mono">
                      {hospital.hospital_slug}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="mt-2 text-[11px] text-muted-foreground">
          Selected: <span className="font-medium">{selectedHospitalIds.length}</span> / {hospitals.length} hospitals
        </div>
      </div>

      <div className="space-y-4">
        <Label className="text-gray-900 uppercase tracking-tight text-[11px]">Module Permissions</Label>
        <div className="border border-gray-200 rounded-lg p-3">
          <p className="text-[11px] text-gray-600 mb-3">
            Fine-grained permission control per module. These are saved with the user permissions payload.
          </p>

          <div className="overflow-auto border border-gray-200 rounded max-h-[460px]">
            <table className="w-full text-[11px]">
              <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                <tr>
                  <th className="text-left px-3 py-2 font-semibold text-gray-700 whitespace-nowrap">Module</th>
                  <th className="text-left px-3 py-2 font-semibold text-gray-700 whitespace-nowrap">Select All</th>
                  <th className="text-left px-3 py-2 font-semibold text-gray-700 whitespace-nowrap">Permissions</th>
                </tr>
              </thead>
              <tbody>
                {permissionModules.map((module, index) => {
                  const moduleValues = permissions[module.key] as Record<string, boolean>;
                  const allSelected = module.permissions.every((p) => checkedValue(moduleValues[p.key]));

                  return (
                    <tr
                      key={module.key}
                      className={`border-b border-gray-100 align-top transition-colors ${index % 2 === 0 ? "bg-white" : "bg-[#f8fafc]"} hover:bg-[#e3f4f3]`}
                    >
                      <td className="px-3 py-2 whitespace-nowrap text-gray-800 font-medium">{module.title}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={() => handleToggleAllModule(module)}
                            disabled={readOnly}
                            className="h-3.5 w-3.5 rounded border-gray-300 accent-primary"
                          />
                          <span className="text-[11px] text-gray-700">All</span>
                        </label>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-x-4 gap-y-1 min-w-[900px]">
                          {module.permissions.map((permission) => (
                            <label key={permission.key} className="inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checkedValue(moduleValues[permission.key])}
                                onChange={(e) => handlePermissionChange(module.key, permission.key, e.target.checked)}
                                disabled={readOnly}
                                className="h-3.5 w-3.5 rounded border-gray-300 accent-primary"
                              />
                              <span className="text-[11px] text-gray-700">{permission.label}</span>
                            </label>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-gray-200/50">
        <Label className="mb-2 text-gray-900 uppercase tracking-tight text-[11px]">Permission Summary</Label>
        <div className="text-[11px] text-gray-600 space-y-1">
          <p>User Role: <span className="font-medium">{roleDisplayMap[user.role] || user.role}</span></p>
          <p>Active Modules: <span className="font-medium">{activeModulesCount} / {permissionModules.length}</span></p>
        </div>
      </div>
    </div>
  );
};

export default PermissionsTab;
