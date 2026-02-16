import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { patientsApi } from "@/api/modules";
import { toast } from "sonner";

export interface Patient {
  id: string;
  mrn: string;
  barcode: string | null;
  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
  date_of_birth: string | null;
  age: number | null;
  gender: string | null;
  phone: string | null;
  email: string | null;
  blood_group: string | null;
  address: string | null;
  street_address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  country: string | null;
  emergency_contact: string | null;
  next_of_kin_name: string | null;
  next_of_kin_relationship: string | null;
  insurance_id: string | null;
  status: string;
  department: string | null;
  last_visit: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  modified_by: string | null;
}

export const usePatients = () => {
  return useQuery({
    queryKey: ["patients"],
    queryFn: () => patientsApi.list() as Promise<Patient[]>,
  });
};

export const useCreatePatient = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patient: Omit<Patient, "id" | "created_at" | "updated_at" | "created_by" | "modified_by">) => {
      return patientsApi.create(patient);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["patients"] });
      toast.success("Patient registered successfully");
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdatePatient = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Patient> & { id: string }) => {
      return patientsApi.update(id, updates);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["patients"] });
      toast.success("Patient updated successfully");
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useDeletePatient = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      return patientsApi.delete(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["patients"] });
      toast.success("Patient deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
};
