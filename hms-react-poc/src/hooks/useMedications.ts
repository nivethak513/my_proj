import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { medicationsApi } from "@/api/modules";
import { toast } from "sonner";

// ── Medication Orders ───────────────────
export const useMedicationOrders = () =>
  useQuery({ queryKey: ["medication_orders"], queryFn: () => medicationsApi.orders.list() });

export const usePatientMedicationOrders = (patientId?: string) =>
  useQuery({
    queryKey: ["medication_orders", "patient", patientId],
    enabled: !!patientId,
    queryFn: () => medicationsApi.orders.byPatient(patientId!),
  });

export const useCreateMedicationOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => medicationsApi.orders.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["medication_orders"] }); toast.success("Medication order created"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdateMedicationOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: any) => medicationsApi.orders.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["medication_orders"] }); toast.success("Order updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Medication Administrations ──────────
export const useMedicationAdministrations = () =>
  useQuery({ queryKey: ["medication_administrations"], queryFn: () => medicationsApi.administrations.list() });

export const useCreateMedicationAdministration = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => medicationsApi.administrations.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["medication_administrations"] }); toast.success("Administration recorded"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Medication List (Master Data) ───────
export const useMedicationList = () =>
  useQuery({ queryKey: ["medication_list"], queryFn: () => medicationsApi.medicationList.list() });

export const useCreateMedication = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => medicationsApi.medicationList.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["medication_list"] }); toast.success("Medication added"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useDeleteMedication = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => medicationsApi.medicationList.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["medication_list"] }); toast.success("Medication deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

// ── Short aliases (used by MedicationsPage) ──
export { useMedicationOrders as useMedOrders };
export { useCreateMedicationOrder as useCreateMedOrder };
export { useUpdateMedicationOrder as useUpdateMedOrder };
export { useMedicationAdministrations as useMedAdministrations };
export { useCreateMedication as useCreateMedicationListItem };
export { useDeleteMedication as useDeleteMedicationListItem };

// ── Type exports ──
export type MedOrder = any;
export type MedAdministration = any;
export type MedicationListItem = any;
