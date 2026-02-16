import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { auditApi } from "@/api/modules";

export interface AuditLog {
  id: string;
  timestamp: string;
  user_email: string | null;
  user_role: string | null;
  action: string;
  model_name: string | null;
  object_repr: string | null;
  ip_address: string | null;
  department: string | null;
  metadata: Record<string, unknown> | null;
}

export const useAuditLogs = (actionFilter?: string) =>
  useQuery({
    queryKey: ["audit_logs", actionFilter],
    queryFn: () => {
      const action = actionFilter && actionFilter !== "all" ? actionFilter : undefined;
      return auditApi.list(action) as Promise<AuditLog[]>;
    },
  });

export const useCreateAuditLog = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (log: Omit<AuditLog, "id">) => auditApi.create(log),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["audit_logs"] }); },
  });
};
