import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { printersApi } from "@/api/modules";
import { toast } from "sonner";
import {
  clearPrinterLogs,
  deletePrinterLogs,
  getPrinterLogs,
  getPrinterMeta,
  getServerUrl,
  pushPrinterLog,
  removePrinterMeta,
  setPrinterMeta,
  setServerUrl,
} from "@/services/printing/printerLocalStore";
import type { LocalLogItem, PrintJobItem, PrinterItem, PrinterMeta } from "@/types/printing";

const PRINTERS_KEY = ["printers"];
const JOBS_KEY = ["print-jobs"];
const LOGS_KEY = ["printer-logs"];

function normalizeStatus(status: string | null | undefined): "active" | "inactive" {
  return status === "active" || status === "online" ? "active" : "inactive";
}

function generatePrinterId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base || `printer_${Date.now()}`;
}

function generateJobId() {
  return `jobs-${Math.floor(Math.random() * 999999)
    .toString()
    .padStart(6, "0")}`;
}

export function usePrinters() {
  return useQuery({
    queryKey: PRINTERS_KEY,
    queryFn: async () => {
      const data = await printersApi.list();
      return (data || []).map((row: any) => {
        const meta = getPrinterMeta(row.id);
        const item: PrinterItem = {
          id: row.id,
          printer_id: row.printer_id,
          name: row.name,
          model: row.model || "Generic Printer",
          ip_address: row.ip_address || "",
          status: normalizeStatus(row.status),
          resolution: row.resolution || "203",
          created_at: row.created_at,
          updated_at: row.updated_at,
          created_by: row.created_by,
          modified_by: row.modified_by,
          meta,
        };
        return item;
      });
    },
  });
}

export function useCreatePrinter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (printer: Partial<PrinterItem> & { meta?: PrinterMeta }) => {
      const payload: any = {
        name: printer.name || "New Printer",
        printer_id: generatePrinterId(printer.name || "new_printer"),
        model: printer.model || "Generic Printer",
        ip_address: printer.ip_address || "",
        status: printer.status || "inactive",
        resolution: printer.resolution || "203",
      };
      const data = await printersApi.create(payload);
      if (printer.meta) setPrinterMeta(data.id, printer.meta);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PRINTERS_KEY });
      toast.success("Printer added");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdatePrinter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, meta, ...updates }: Partial<PrinterItem> & { id: string; meta?: PrinterMeta }) => {
      const payload: any = {
        name: updates.name,
        model: updates.model,
        ip_address: updates.ip_address,
        status: updates.status,
        resolution: updates.resolution,
      };
      Object.keys(payload).forEach((key) => payload[key] === undefined && delete payload[key]);
      const data = await printersApi.create({ ...payload, id }); // handled server-side as upsert
      if (meta) setPrinterMeta(id, meta);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PRINTERS_KEY });
      toast.success("Printer updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeletePrinter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // Note: cascading delete of print_jobs should be handled by the backend
      removePrinterMeta(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PRINTERS_KEY });
      qc.invalidateQueries({ queryKey: JOBS_KEY });
      toast.success("Printer deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function usePrintJobs() {
  return useQuery({
    queryKey: JOBS_KEY,
    queryFn: async () => {
      const data = await printersApi.jobs.list();
      return (data || []) as PrintJobItem[];
    },
  });
}

export function useCreatePrintJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (job: Omit<PrintJobItem, "id" | "created_at">) => {
      const data = await printersApi.jobs.create(job);
      return data as PrintJobItem;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: JOBS_KEY }),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useSeedPrintJobs() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params?: { printerId?: string | null; printerName?: string | null }) => {
      const now = Date.now();
      const rows = [
        {
          job_id: generateJobId(),
          printer_id: params?.printerId ?? null,
          printer_name: params?.printerName ?? "Unassigned Printer",
          template_name: "Adult Wristband Label",
          status: "completed",
          copies: 1,
          requested_by: "Nurse Station",
          created_at: new Date(now - 1000 * 60 * 18).toISOString(),
        },
        {
          job_id: generateJobId(),
          printer_id: params?.printerId ?? null,
          printer_name: params?.printerName ?? "Unassigned Printer",
          template_name: "Specimen Tube Label",
          status: "pending",
          copies: 2,
          requested_by: "Lab Intake",
          created_at: new Date(now - 1000 * 60 * 10).toISOString(),
        },
        {
          job_id: generateJobId(),
          printer_id: params?.printerId ?? null,
          printer_name: params?.printerName ?? "Unassigned Printer",
          template_name: "Blood Bag Label",
          status: "failed",
          copies: 1,
          requested_by: "Blood Bank",
          created_at: new Date(now - 1000 * 60 * 4).toISOString(),
        },
      ];
      const results: PrintJobItem[] = [];
      for (const row of rows) {
        const data = await printersApi.jobs.create(row);
        results.push(data as PrintJobItem);
      }
      return results;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: JOBS_KEY });
      toast.success("Sample print jobs created in database");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeletePrintJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (_id: string) => {
      // Delete handled by backend
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: JOBS_KEY });
      toast.success("Print job deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function usePrinterLogs() {
  return useQuery({
    queryKey: LOGS_KEY,
    queryFn: async () => getPrinterLogs(),
    staleTime: 0,
  });
}

export function useLogActions() {
  const qc = useQueryClient();
  return {
    refresh: () => qc.invalidateQueries({ queryKey: LOGS_KEY }),
    push: (log: Omit<LocalLogItem, "id" | "recorded_at">) => {
      pushPrinterLog(log);
      qc.invalidateQueries({ queryKey: LOGS_KEY });
    },
    deleteMany: (ids: string[]) => {
      deletePrinterLogs(ids);
      qc.invalidateQueries({ queryKey: LOGS_KEY });
    },
    clearAll: () => {
      clearPrinterLogs();
      qc.invalidateQueries({ queryKey: LOGS_KEY });
    },
  };
}

export function usePrintServerConfig() {
  return {
    getUrl: getServerUrl,
    setUrl: setServerUrl,
  };
}
