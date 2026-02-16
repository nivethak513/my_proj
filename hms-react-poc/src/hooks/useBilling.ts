import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { billingApi } from "@/api/modules";
import { toast } from "sonner";

export const useInvoices = () =>
  useQuery({ queryKey: ["invoices"], queryFn: () => billingApi.invoices.list() });

export const useCreateInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => billingApi.invoices.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["invoices"] }); toast.success("Invoice created"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdateInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: any) => billingApi.invoices.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["invoices"] }); toast.success("Invoice updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const usePayments = () =>
  useQuery({ queryKey: ["payments"], queryFn: () => billingApi.payments.list() });

export const useCreatePayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => billingApi.payments.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      toast.success("Payment recorded");
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useInsuranceClaims = () =>
  useQuery({ queryKey: ["insurance_claims"], queryFn: () => billingApi.claims.list() });

export const useCreateInsuranceClaim = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => billingApi.claims.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["insurance_claims"] }); toast.success("Claim submitted"); },
    onError: (e: Error) => toast.error(e.message),
  });
};
