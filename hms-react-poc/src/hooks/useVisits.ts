import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { visitsApi } from "@/api/modules";
import { toast } from "sonner";

export interface Visit {
  id: string;
  visit_number: string;
  patient_id: string | null;
  patient_name: string | null;
  mrn: string | null;
  visit_type: string;
  status: string;
  department: string | null;
  doctor: string | null;
  visit_date: string;
  ward: string | null;
  bed: string | null;
  payment_type: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  modified_by: string | null;
}

export const useVisits = () => {
  return useQuery({
    queryKey: ["visits"],
    queryFn: () => visitsApi.list() as Promise<Visit[]>,
  });
};

export const useCreateVisit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (visit: Omit<Visit, "id" | "created_at" | "updated_at" | "created_by" | "modified_by">) => {
      return visitsApi.create(visit);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["visits"] }); toast.success("Visit created"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const usePatientVisits = (patientId?: string) =>
  useQuery({
    queryKey: ["visits", "patient", patientId],
    enabled: !!patientId,
    queryFn: () => visitsApi.byPatient(patientId!) as Promise<Visit[]>,
  });

export const useUpdateVisit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Visit> & { id: string }) => {
      return visitsApi.update(id, updates);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["visits"] }); toast.success("Visit updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};
