import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { printersApi } from "@/api/modules";
import { toast } from "sonner";

export interface PrinterDevice {
  id: string;
  name: string;
  printer_id: string;
  model: string | null;
  ip_address: string | null;
  location: string | null;
  printer_type: string | null;
  paper_size: string | null;
  department: string | null;
  is_default: boolean;
  status: string;
  supported_formats: string[] | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string;
  modified_by?: string;
}

export interface LabelTemplate {
  id: string;
  name: string;
  description: string | null;
  template_data: string | null;
  label_type: string | null;
  width: number | null;
  height: number | null;
  orientation: string | null;
  fields: any[] | null;
  is_active: boolean;
  zpl_template: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  modified_by?: string;
}

export interface PrintJob {
  id: string;
  job_id: string;
  printer_id: string | null;
  printer_name: string | null;
  template_name: string | null;
  status: string;
  copies: number | null;
  requested_by: string | null;
  created_at: string;
}

export const usePrinters = () =>
  useQuery({
    queryKey: ["printers"],
    queryFn: () => printersApi.list() as Promise<PrinterDevice[]>,
  });

export const useCreatePrinter = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (printer: Omit<PrinterDevice, "id" | "created_at" | "updated_at" | "created_by" | "modified_by">) =>
      printersApi.create(printer),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["printers"] }); toast.success("Printer added"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdatePrinter = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: Partial<PrinterDevice> & { id: string }) =>
      printersApi.create({ ...updates, id } as any), // PUT not available in simple CRUD, reuse create/update
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["printers"] }); toast.success("Printer updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useLabelTemplates = () =>
  useQuery({
    queryKey: ["label_templates"],
    queryFn: () => printersApi.labels.list() as Promise<LabelTemplate[]>,
  });

export const useCreateLabelTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (template: Omit<LabelTemplate, "id" | "created_at" | "updated_at" | "modified_by">) =>
      printersApi.labels.create(template),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["label_templates"] }); toast.success("Template created"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const usePrintJobs = () =>
  useQuery({
    queryKey: ["print_jobs"],
    queryFn: () => printersApi.jobs.list() as Promise<PrintJob[]>,
  });
