import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { appointmentsApi, infrastructureApi } from "@/api/modules";
import { toast } from "sonner";

export interface Appointment {
  id: string;
  patient_name: string | null;
  patient_id: string | null;
  department: string | null;
  doctor: string | null;
  appointment_time: string;
  appointment_date: string;
  duration: string | null;
  status: string;
  reason: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string;
  modified_by?: string;
}

export const useAppointments = (date?: string) =>
  useQuery({
    queryKey: ["appointments", date],
    queryFn: async () => {
      const data = await appointmentsApi.list();
      if (date) return (data as Appointment[]).filter((a) => a.appointment_date === date);
      return data as Appointment[];
    },
  });

export const useCreateAppointment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (appt: Omit<Appointment, "id" | "created_at" | "updated_at" | "created_by" | "modified_by">) =>
      appointmentsApi.create(appt),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["appointments"] }); toast.success("Appointment booked"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdateAppointment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: Partial<Appointment> & { id: string }) =>
      appointmentsApi.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["appointments"] }); toast.success("Appointment updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useDepartments = () =>
  useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const data = await infrastructureApi.departments.list();
      return data as { id: string; name: string }[];
    },
  });

export const useDoctors = () =>
  useQuery({
    queryKey: ["doctors_distinct"],
    queryFn: async () => {
      const data = await appointmentsApi.list();
      const docs = (data as Appointment[])
        .map((d) => d.doctor)
        .filter((d): d is string => !!d && d !== "");
      return [...new Set(docs)].sort();
    },
  });

export const useWards = () =>
  useQuery({
    queryKey: ["wards_active"],
    queryFn: async () => {
      const data = await infrastructureApi.wards.list();
      return data as { id: string; name: string }[];
    },
  });

export const useBeds = () =>
  useQuery({
    queryKey: ["beds_available"],
    queryFn: async () => {
      const data = await infrastructureApi.beds.list();
      return data as { id: string; bed_number: string; ward_id: string; status: string }[];
    },
  });

export const usePaymentTypes = () =>
  useQuery({
    queryKey: ["payment_types"],
    queryFn: async () => {
      return ["Self Pay", "Insurance", "Corporate", "Government", "Charity", "HMO", "PPO", "Medicare", "Medicaid"];
    },
  });
