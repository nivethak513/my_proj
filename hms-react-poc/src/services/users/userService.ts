import { usersApi } from "@/api/modules";
import type { User, UserExtraState, UserRole } from "@/types/users";
import { createDefaultPermissions, normalizeUserPermissions } from "@/utils/users/userPermissions";

const META_KEY = "users-module-extra-v1";

type ExtrasMap = Record<string, UserExtraState>;

function getExtras(): ExtrasMap {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(META_KEY) || "{}") as ExtrasMap;
  } catch {
    return {};
  }
}

function saveExtras(next: ExtrasMap) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(META_KEY, JSON.stringify(next));
}

function upsertUserExtra(userId: string, data: UserExtraState) {
  const current = getExtras();
  current[userId] = { ...(current[userId] || {}), ...data };
  saveExtras(current);
}

function removeUserExtra(userId: string) {
  const current = getExtras();
  delete current[userId];
  saveExtras(current);
}

function mapDbRoleToUi(role: string | null | undefined): UserRole {
  const r = String(role || "").toLowerCase();
  if (r === "super_admin") return "Admin";
  if (r === "admin") return "Admin";
  if (r === "labmanager" || r === "lab_manager") return "LabManager";
  if (r === "datamanager" || r === "data_manager") return "DataManager";
  if (r === "samplemanager" || r === "sample_manager") return "SampleManager";
  if (r === "labtechnician" || r === "lab_technician") return "LabTechnician";
  if (r === "visitingscientist" || r === "visiting_scientist") return "VisitingScientist";
  if (r === "nurse") return "Nurse";
  if (r === "doctor") return "Doctor";
  if (r === "billing") return "Billing";
  if (r === "radiologist") return "Radiologist";
  if (r === "pharmacist") return "Pharmacist";
  return "ReadOnly";
}

function mapUiRoleToDb(role: UserRole): string {
  if (role === "ReadOnly") return "readonly";
  if (role === "LabManager") return "labmanager";
  if (role === "DataManager") return "datamanager";
  if (role === "SampleManager") return "samplemanager";
  if (role === "LabTechnician") return "labtechnician";
  if (role === "VisitingScientist") return "visitingscientist";
  if (role === "Nurse") return "nurse";
  if (role === "Doctor") return "doctor";
  if (role === "Billing") return "billing";
  if (role === "Radiologist") return "radiologist";
  if (role === "Pharmacist") return "pharmacist";
  return "admin";
}

function generateEmployeeId() {
  const n = Math.floor(Math.random() * 999999)
    .toString()
    .padStart(6, "0");
  return `EMP-${n}`;
}

export const userService = {
  async fetchUsers(): Promise<User[]> {
    const data = await usersApi.list();

    const extras = getExtras();

    return (data || []).map((row: any) => {
      const key = row.user_id || row.id;
      const extra = extras[key] || extras[row.id] || {};
      const role = mapDbRoleToUi(row.role);

      const permissions = normalizeUserPermissions(role, extra.permissions || null);

      return {
        id: row.id,
        user_id: row.user_id,
        employee_id: row.employee_id,
        name: row.name,
        email: row.email,
        role,
        status: row.is_active ? "Active" : "Inactive",
        permissions,
        projectIds: extra.projectIds || [],
        allowedFields: extra.allowedFields,
        allowedFieldChoices: extra.allowedFieldChoices,
        hospital_ids: row.hospital_ids || [],
        created_at: row.created_at,
        updated_at: row.updated_at,
        created_by: row.created_by,
        modified_by: row.modified_by,
        last_sign_in_at: row.last_login,
        email_confirmed_at: null,
      };
    });
  },

  async createUser(userData: { name: string; email: string; role: UserRole; password: string; projectIds?: string[] }): Promise<User> {
    const insertPayload = {
      employee_id: generateEmployeeId(),
      name: userData.name,
      email: userData.email,
      role: mapUiRoleToDb(userData.role),
      is_active: true,
      password: userData.password,
    };

    const data = await usersApi.create(insertPayload);

    const defaults = createDefaultPermissions(userData.role);
    const persistedUserKey = data.user_id || data.id;
    const projectIds = userData.projectIds || [];

    upsertUserExtra(persistedUserKey, {
      permissions: defaults,
      projectIds,
    });

    return {
      id: data.id,
      user_id: data.user_id,
      employee_id: data.employee_id,
      name: data.name,
      email: data.email,
      role: userData.role,
      status: "Active",
      permissions: defaults,
      projectIds,
      created_at: data.created_at,
      updated_at: data.updated_at,
      created_by: data.created_by,
      modified_by: data.modified_by,
      last_sign_in_at: data.last_login,
      email_confirmed_at: null,
    };
  },

  async updateUser(user: User): Promise<void> {
    await usersApi.update(user.id, {
      name: user.name,
      email: user.email,
      role: mapUiRoleToDb(user.role),
      is_active: user.status === "Active",
      hospital_ids: user.hospital_ids ?? null,
    });

    const userKey = user.user_id || user.id;

    upsertUserExtra(userKey, {
      permissions: user.permissions,
      projectIds: user.projectIds || [],
      allowedFields: user.allowedFields,
      allowedFieldChoices: user.allowedFieldChoices,
    });
  },

  async deleteUser(user: User): Promise<void> {
    await usersApi.delete(user.id);

    const userKey = user.user_id || user.id;
    removeUserExtra(user.id);
    if (userKey !== user.id) removeUserExtra(userKey);
  },
};
