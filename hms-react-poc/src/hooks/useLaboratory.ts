import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { laboratoryApi } from "@/api/modules";
import { toast } from "sonner";

// ── Lab Orders ──────────────────────────
export const useLaboratoryOrders = () =>
  useQuery({ queryKey: ["lab_orders"], queryFn: () => laboratoryApi.orders.list() });

export const usePatientLabOrders = (patientId?: string) =>
  useQuery({
    queryKey: ["lab_orders", "patient", patientId],
    enabled: !!patientId,
    queryFn: () => laboratoryApi.orders.byPatient(patientId!),
  });

export const useCreateLaboratoryOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => laboratoryApi.orders.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lab_orders"] }); toast.success("Lab order created"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdateLaboratoryOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: any) => laboratoryApi.orders.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lab_orders"] }); toast.success("Lab order updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Lab Results ─────────────────────────
export const useLaboratoryResults = (orderId?: string) =>
  useQuery({
    queryKey: orderId ? ["lab_results", "order", orderId] : ["lab_results"],
    enabled: orderId ? !!orderId : true,
    queryFn: () => orderId ? laboratoryApi.results.byOrder(orderId) : laboratoryApi.results.list(),
  });


export const useLaboratoryResultsByOrder = (orderId?: string) =>
  useQuery({
    queryKey: ["lab_results", "order", orderId],
    enabled: !!orderId,
    queryFn: () => laboratoryApi.results.byOrder(orderId!),
  });

export const useCreateLaboratoryResult = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => laboratoryApi.results.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lab_results"] }); toast.success("Result added"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Lab Samples ─────────────────────────
export const useLaboratorySamples = () =>
  useQuery({ queryKey: ["lab_samples"], queryFn: () => laboratoryApi.samples.list() });

export const useCreateLaboratorySample = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => laboratoryApi.samples.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lab_samples"] }); toast.success("Sample created"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Test Name List (Master Data) ────────
export const useTestNameList = () =>
  useQuery({ queryKey: ["test_name_list"], queryFn: () => laboratoryApi.testNames.list() });

export const useCreateTestName = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => laboratoryApi.testNames.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["test_name_list"] }); toast.success("Test name added"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useDeleteTestName = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => laboratoryApi.testNames.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["test_name_list"] }); toast.success("Test name deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Short aliases (used by LaboratoryPage) ──
export { useLaboratoryOrders as useLabOrders };
export { useCreateLaboratoryOrder as useCreateLabOrder };
export { useUpdateLaboratoryOrder as useUpdateLabOrder };
export { useLaboratoryResults as useLabResults };
export { useLaboratoryResultsByOrder as useLabResultsByOrder };
export { useCreateLaboratoryResult as useCreateLabResult };
export { useLaboratorySamples as useLabSamples };
export { useCreateLaboratorySample as useCreateLabSample };
export { useCreateTestName as useCreateTestNameListItem };
export { useDeleteTestName as useDeleteTestNameListItem };

// ── Type exports ──
export type LabOrder = any;
export type LabResult = any;
export type TestNameListItem = any;
