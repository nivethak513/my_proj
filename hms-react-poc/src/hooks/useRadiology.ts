import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { radiologyApi } from "@/api/modules";
import { toast } from "sonner";

// ── Radiology Orders ────────────────────
export const useRadiologyOrders = () =>
  useQuery({ queryKey: ["radiology_orders"], queryFn: () => radiologyApi.orders.list() });

export const usePatientRadiologyOrders = (patientId?: string) =>
  useQuery({
    queryKey: ["radiology_orders", "patient", patientId],
    enabled: !!patientId,
    queryFn: () => radiologyApi.orders.byPatient(patientId!),
  });

export const useCreateRadiologyOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => radiologyApi.orders.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["radiology_orders"] }); toast.success("Radiology order created"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdateRadiologyOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: any) => radiologyApi.orders.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["radiology_orders"] }); toast.success("Order updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Radiology Reports ───────────────────
export const useRadiologyReports = () =>
  useQuery({ queryKey: ["radiology_reports"], queryFn: () => radiologyApi.reports.list() });

export const useRadiologyReportsByOrder = (orderId?: string) =>
  useQuery({
    queryKey: ["radiology_reports", "order", orderId],
    enabled: !!orderId,
    queryFn: () => radiologyApi.reports.byOrder(orderId!),
  });

export const useCreateRadiologyReport = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => radiologyApi.reports.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["radiology_reports"] }); toast.success("Report created"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Procedure List (Master Data) ────────
export const useProcedureList = () =>
  useQuery({ queryKey: ["procedure_list"], queryFn: () => radiologyApi.procedures.list() });

export const useCreateProcedure = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => radiologyApi.procedures.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["procedure_list"] }); toast.success("Procedure added"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useDeleteProcedure = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => radiologyApi.procedures.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["procedure_list"] }); toast.success("Procedure deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Short aliases (used by RadiologyPage) ──
export { useRadiologyOrders as useRadOrders };
export { useCreateRadiologyOrder as useCreateRadOrder };
export { useUpdateRadiologyOrder as useUpdateRadOrder };
export { useRadiologyReports as useRadReports };
export { useCreateProcedure as useCreateProcedureListItem };
export { useDeleteProcedure as useDeleteProcedureListItem };

// ── Type exports ──
export type RadOrder = any;
export type ProcedureListItem = any;
