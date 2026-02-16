import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { printersApi } from "@/api/modules";
import { toast } from "sonner";
import { createDefaultTemplate, toTemplate, toTemplatePayload } from "@/services/printing/labelsMapper";
import type { LabelElement, LabelTemplate } from "@/types/printing";

const KEY = ["labels"];

function el(
  id: string,
  type: LabelElement["type"],
  x: number,
  y: number,
  width: number,
  height: number,
  value: string,
  dataBinding?: string,
  fontSize = 3,
  bold = false,
): LabelElement {
  return {
    id,
    templateId: "",
    type,
    x,
    y,
    width,
    height,
    value,
    dataBinding,
    fontSize,
    bold,
    rotation: 0,
    name: value,
  };
}

const realisticSeedTemplates: Partial<LabelTemplate>[] = [
  {
    name: "Adult Wristband Label",
    description: "Patient identity wristband with MRN barcode and allergy field.",
    width: 250,
    height: 25,
    labelsPerRow: 1,
    orientation: "landscape",
    isActive: true,
    elements: [
      el("wb-1", "text", 4, 3, 120, 5, "PATIENT NAME", "patient_name", 4, true),
      el("wb-2", "text", 4, 9, 120, 4, "MRN: 00001234", "mrn", 3, true),
      el("wb-3", "text", 4, 14, 120, 4, "DOB: 1985-06-24  SEX: F", "dob_sex", 3, false),
      el("wb-4", "text", 4, 19, 120, 4, "ALLERGY: NKDA", "allergy", 3, false),
      el("wb-5", "barcode", 130, 3, 112, 13, "00001234", "mrn", 3, false),
      el("wb-6", "text", 164, 18, 40, 4, "MRN", undefined, 2.5, false),
    ],
  },
  {
    name: "Specimen Tube Label",
    description: "Lab tube label with accession barcode and collection time.",
    width: 50,
    height: 25,
    labelsPerRow: 1,
    orientation: "portrait",
    isActive: true,
    elements: [
      el("sp-1", "text", 2, 2, 44, 4, "CHEMISTRY PANEL", "test_name", 2.8, true),
      el("sp-2", "text", 2, 6.5, 44, 3.5, "PAT: JOHN DOE", "patient_name", 2.4, false),
      el("sp-3", "text", 2, 10, 44, 3.5, "COLL: 2026-02-11 08:30", "collected_at", 2.3, false),
      el("sp-4", "barcode", 2, 13.5, 46, 8.5, "A2602110830", "accession_no", 2.2, false),
      el("sp-5", "text", 17, 22, 20, 2.5, "A2602110830", "accession_no", 2, false),
    ],
  },
  {
    name: "Medication Bin Label",
    description: "Medication preparation/dispensing label for ward bins.",
    width: 76,
    height: 38,
    labelsPerRow: 1,
    orientation: "portrait",
    isActive: true,
    elements: [
      el("md-1", "text", 2, 2, 70, 5, "PARACETAMOL 500MG", "drug_name", 3.6, true),
      el("md-2", "text", 2, 8, 70, 4, "Dose: 1 tab q6h", "dose", 2.8, false),
      el("md-3", "text", 2, 12.5, 70, 4, "Ward: MED-2   Bed: 12", "location", 2.8, false),
      el("md-4", "text", 2, 17, 70, 4, "Prepared: 2026-02-11 09:00", "prepared_at", 2.6, false),
      el("md-5", "barcode", 2, 21.5, 72, 11, "RX-20260211-0091", "order_no", 2.4, false),
      el("md-6", "text", 21, 33.5, 34, 3, "RX-20260211-0091", "order_no", 2.2, false),
    ],
  },
  {
    name: "Blood Bag Label",
    description: "Transfusion blood unit label with ABO/Rh and unit barcode.",
    width: 100,
    height: 50,
    labelsPerRow: 1,
    orientation: "portrait",
    isActive: true,
    elements: [
      el("bb-1", "text", 3, 3, 94, 5, "BLOOD BANK - RBC UNIT", "component", 3.6, true),
      el("bb-2", "text", 3, 9, 40, 5, "ABO/Rh: O+", "abo_rh", 3.2, true),
      el("bb-3", "text", 46, 9, 51, 5, "Vol: 350 mL", "volume", 3, false),
      el("bb-4", "text", 3, 15, 94, 4, "Donor ID: D-002381", "donor_id", 2.8, false),
      el("bb-5", "text", 3, 19.5, 94, 4, "Expires: 2026-03-08", "expiry_date", 2.8, false),
      el("bb-6", "barcode", 3, 24.5, 94, 16, "U260211938475", "unit_no", 2.6, false),
      el("bb-7", "text", 30, 42, 42, 3.5, "U260211938475", "unit_no", 2.4, false),
    ],
  },
];

export function useLabels() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const data = await printersApi.labels.list();
      const rows = data || [];
      const existingNames = new Set(
        rows.map((row: any) => String(row.name || "").trim().toLowerCase()),
      );
      const missingTemplates = realisticSeedTemplates.filter(
        (template) => !existingNames.has(String(template.name || "").trim().toLowerCase()),
      );

      if (missingTemplates.length === 0) {
        return rows.map((row: any) => toTemplate(row));
      }

      const seeded: any[] = [];
      for (const template of missingTemplates) {
        const payload = toTemplatePayload(template);
        const created = await printersApi.labels.create(payload);
        seeded.push(created);
      }

      return [...rows, ...seeded]
        .sort((a: any, b: any) => String(a.name).localeCompare(String(b.name)))
        .map((row: any) => toTemplate(row));
    },
  });
}

export function useCreateLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (template: Partial<LabelTemplate>) => {
      const payload = toTemplatePayload(template);
      const data = await printersApi.labels.create(payload);
      return toTemplate(data as any);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success("Template created");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (template: LabelTemplate) => {
      const payload = toTemplatePayload(template);
      const data = await printersApi.labels.update(template.id, payload);
      return toTemplate(data as any);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success("Template saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await printersApi.labels.delete(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success("Template deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDuplicateLabel() {
  const create = useCreateLabel();
  return useMutation({
    mutationFn: async (template: LabelTemplate) => {
      const clone = createDefaultTemplate(`${template.name} (Copy)`);
      return create.mutateAsync({ ...template, ...clone, id: "" });
    },
  });
}
