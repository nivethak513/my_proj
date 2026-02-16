import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usersApi, rbacApi } from "@/api/modules";
import { toast } from "sonner";

export interface UserRecord {
  id: string;
  user_id: string | null;
  employee_id: string;
  name: string;
  email: string;
  role: string;
  department: string | null;
  phone: string | null;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string;
  modified_by?: string;
}

export interface RbacPermission {
  id: string;
  role: string;
  module: string;
  access_level: string;
}

export const useUsersTable = () =>
  useQuery({
    queryKey: ["users"],
    queryFn: () => usersApi.list() as Promise<UserRecord[]>,
  });

export const useCreateUserRecord = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (user: Omit<UserRecord, "id" | "created_at" | "updated_at" | "created_by" | "modified_by">) =>
      usersApi.create(user),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); toast.success("User created"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdateUserRecord = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: Partial<UserRecord> & { id: string }) =>
      usersApi.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); toast.success("User updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useRbacPermissions = () =>
  useQuery({
    queryKey: ["rbac_permissions"],
    queryFn: () => rbacApi.list() as Promise<RbacPermission[]>,
  });

export const useUpdateRbacPermission = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: Partial<RbacPermission> & { id: string }) =>
      rbacApi.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["rbac_permissions"] }); toast.success("Permission updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};
