export type ElementType = "text" | "barcode" | "qrcode" | "image" | "line" | "rectangle" | "circle" | "date" | "time";

export interface LabelElement {
  id: string;
  templateId: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  value?: string;
  name?: string;
  dataBinding?: string;
  fontSize?: number;
  bold?: boolean;
  rotation?: number;
}

export interface LabelTemplate {
  id: string;
  name: string;
  description: string;
  width: number;
  height: number;
  labelsPerRow: number;
  orientation: "portrait" | "landscape";
  printerIds: string[];
  isActive: boolean;
  reference: string;
  density: number;
  speed: number;
  direction: number;
  codepage: string;
  custom_zpl: string;
  elements: LabelElement[];
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string | null;
  modifiedBy?: string | null;
}

export interface PrinterMeta {
  port: string;
  description: string;
}

export interface PrinterItem {
  id: string;
  printer_id: string;
  name: string;
  model: string;
  ip_address: string;
  status: "active" | "inactive";
  resolution: string;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  modified_by?: string | null;
  meta: PrinterMeta;
}

export interface PrintJobItem {
  id: string;
  job_id: string;
  printer_id: string | null;
  printer_name: string | null;
  template_name: string | null;
  status: string;
  copies: number | null;
  requested_by: string | null;
  created_at: string;
  updated_at?: string | null;
  created_by?: string | null;
  modified_by?: string | null;
}

export interface LocalLogItem {
  id: string;
  recorded_at: string;
  level: "INFO" | "SUCCESS" | "WARNING" | "ERROR";
  source: string;
  message: string;
  details?: string;
}
