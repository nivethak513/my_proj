import type { LabelElement, LabelTemplate } from "@/types/printing";

interface LabelTemplateRow {
  id: string;
  name: string;
  description: string | null;
  template_data: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  modified_by: string | null;
}

const defaultTemplateData: {
  width: number; height: number; labelsPerRow: number;
  orientation: "portrait" | "landscape"; printerIds: string[];
  isActive: boolean; reference: string; density: number; speed: number;
  direction: number; codepage: string; custom_zpl: string; elements: LabelElement[];
} = {
  width: 25,
  height: 69,
  labelsPerRow: 1,
  orientation: "portrait",
  printerIds: [] as string[],
  isActive: true,
  reference: "0,0",
  density: 10,
  speed: 1,
  direction: 0,
  codepage: "UTF-8",
  custom_zpl: "",
  elements: [] as LabelElement[],
};

export function parseTemplateData(raw: string | null): typeof defaultTemplateData {
  if (!raw) return { ...defaultTemplateData };
  try {
    const parsed = JSON.parse(raw);
    return {
      width: Number(parsed.width) || defaultTemplateData.width,
      height: Number(parsed.height) || defaultTemplateData.height,
      labelsPerRow: Number(parsed.labelsPerRow) || defaultTemplateData.labelsPerRow,
      orientation: String(parsed.orientation) === "landscape" ? "landscape" as const : "portrait" as const,
      printerIds: Array.isArray(parsed.printerIds) ? parsed.printerIds : [],
      isActive: typeof parsed.isActive === "boolean" ? parsed.isActive : true,
      reference: parsed.reference || defaultTemplateData.reference,
      density: Number(parsed.density) || defaultTemplateData.density,
      speed: Number(parsed.speed) || defaultTemplateData.speed,
      direction: Number(parsed.direction) || defaultTemplateData.direction,
      codepage: parsed.codepage || defaultTemplateData.codepage,
      custom_zpl: parsed.custom_zpl || "",
      elements: Array.isArray(parsed.elements) ? parsed.elements : [],
    };
  } catch {
    return { ...defaultTemplateData };
  }
}

export function toTemplate(row: LabelTemplateRow): LabelTemplate {
  const data = parseTemplateData(row.template_data);
  return {
    id: row.id,
    name: row.name,
    description: row.description || "",
    ...data,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
    modifiedBy: row.modified_by,
  };
}

export function toTemplatePayload(template: Partial<LabelTemplate>) {
  const data = {
    width: Number(template.width) || defaultTemplateData.width,
    height: Number(template.height) || defaultTemplateData.height,
    labelsPerRow: Number(template.labelsPerRow) || defaultTemplateData.labelsPerRow,
    orientation: template.orientation === "landscape" ? "landscape" : "portrait",
    printerIds: template.printerIds || [],
    isActive: template.isActive ?? true,
    reference: template.reference || defaultTemplateData.reference,
    density: Number(template.density) || defaultTemplateData.density,
    speed: Number(template.speed) || defaultTemplateData.speed,
    direction: Number(template.direction) || defaultTemplateData.direction,
    codepage: template.codepage || defaultTemplateData.codepage,
    custom_zpl: template.custom_zpl || "",
    elements: template.elements || [],
  };

  return {
    name: (template.name || "").trim(),
    description: template.description || "",
    template_data: JSON.stringify(data),
  };
}

export function createDefaultTemplate(name = "New Template"): LabelTemplate {
  return {
    id: "",
    name,
    description: "",
    ...defaultTemplateData,
  };
}
