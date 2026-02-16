import type { LabelElement, LabelTemplate } from "@/types/printing";

export type PrinterType = "brady_bbp12" | "brady_i3300" | "zebra_zd621" | "generic_ip";

export interface BarcodeSettings {
  barcodeFormat?: string;
}

function getTSPLBarcodeType(settings?: BarcodeSettings): string {
  switch (settings?.barcodeFormat) {
    case "code39":  return "39";
    case "ean13":   return "EAN13";
    case "code128":
    default:        return "128";
  }
}

function getZPLBarcodeCmd(settings?: BarcodeSettings): string {
  switch (settings?.barcodeFormat) {
    case "code39":  return "B3N";
    case "ean13":   return "BEN";
    case "code128":
    default:        return "BCN";
  }
}

function getDataBindingValue(dataBinding: string, rowData: Record<string, unknown>): string | null {
  if (!dataBinding || !rowData) return null;
  const direct = rowData[dataBinding];
  if (direct !== undefined && direct !== null) return String(direct);
  const snake = dataBinding.toLowerCase().replace(/\s+/g, "_");
  const snakeValue = rowData[snake];
  if (snakeValue !== undefined && snakeValue !== null) return String(snakeValue);
  return null;
}

export function generateTSPL2WithData(
  template: LabelTemplate,
  elements: LabelElement[],
  rowData: Record<string, unknown>,
  _printerType: PrinterType = "brady_bbp12",
  barcodeSettings?: BarcodeSettings,
): string {
  if (template.custom_zpl?.trim()) return template.custom_zpl;

  let tspl = "";
  tspl += `CODEPAGE ${template.codepage || "UTF-8"}\n`;
  tspl += `SIZE ${Math.round(template.width * 11.8)},${Math.round(template.height * 11.8)}\n`;
  tspl += `REFERENCE ${template.reference || "0,0"}\n`;
  tspl += `DENSITY ${template.density || 10}\n`;
  tspl += `SPEED ${template.speed || 1}\n`;
  tspl += `DIRECTION ${template.direction || 0}\n`;
  tspl += "SET PEEL OFF\nCLS\n";

  for (const element of elements) {
    const x = Math.floor(element.x * 11.8);
    const y = Math.floor(element.y * 11.8);
    const w = Math.max(1, Math.floor(element.width * 11.8));
    const h = Math.max(1, Math.floor(element.height * 11.8));
    const bound = element.dataBinding ? getDataBindingValue(element.dataBinding, rowData) : null;
    const text = (bound ?? element.value ?? "").toString().replace(/"/g, '\\"');

    if (element.type === "text" || element.type === "date" || element.type === "time") {
      tspl += `TEXT ${x},${y},"${element.bold ? "4" : "3"}",${element.rotation || 0},1,1,"${text}"\n`;
    } else if (element.type === "barcode") {
      tspl += `BARCODE ${x},${y},"${getTSPLBarcodeType(barcodeSettings)}",${h},1,0,2,2,4,"${text || "1234567890"}"\n`;
    } else if (element.type === "qrcode") {
      tspl += `QRCODE ${x},${y},H,4,A,0,M2,S7,"${text || "QR"}"\n`;
    } else if (element.type === "line") {
      tspl += `LINE ${x},${y},${x + w},${y + h},2\n`;
    } else if (element.type === "rectangle") {
      tspl += `BOX ${x},${y},${x + w},${y + h},2\n`;
    } else if (element.type === "circle") {
      tspl += `CIRCLE ${x + Math.floor(w / 2)},${y + Math.floor(h / 2)},${Math.floor(Math.min(w, h) / 2)},2\n`;
    }
  }

  tspl += "SET CUTTER OFF\nPRINT 1\n";
  return tspl;
}

export function generateZPLFromTemplate(
  template: LabelTemplate,
  elements: LabelElement[],
  _printerType: PrinterType = "zebra_zd621",
  rowData: Record<string, unknown> = {},
  barcodeSettings?: BarcodeSettings,
): string {
  if (template.custom_zpl?.trim()) return template.custom_zpl;

  let zpl = "^XA\n";
  zpl += `^PW${Math.round(template.width * 8)}\n`;
  zpl += `^LL${Math.round(template.height * 8)}\n`;
  zpl += "^CI28\n";

  for (const element of elements) {
    const x = Math.round(element.x * 8);
    const y = Math.round(element.y * 8);
    const w = Math.max(8, Math.round(element.width * 8));
    const h = Math.max(8, Math.round(element.height * 8));
    const bound = element.dataBinding ? getDataBindingValue(element.dataBinding, rowData) : null;
    const text = (bound ?? element.value ?? "").toString().replace(/\^/g, " ");

    if (element.type === "text" || element.type === "date" || element.type === "time") {
      zpl += `^FO${x},${y}^A0N,${Math.max(14, h)},${Math.max(8, Math.round(w / 10))}^FD${text}^FS\n`;
    } else if (element.type === "barcode") {
      zpl += `^BY2,2,${h}^FO${x},${y}^${getZPLBarcodeCmd(barcodeSettings)},${h},Y,N,N,A^FD${text || "1234567890"}^FS\n`;
    } else if (element.type === "qrcode") {
      zpl += `^FO${x},${y}^BQN,2,4^FDQA,${text || "QR"}^FS\n`;
    } else if (element.type === "line" || element.type === "rectangle") {
      zpl += `^FO${x},${y}^GB${w},${h},2^FS\n`;
    } else if (element.type === "circle") {
      zpl += `^FO${x},${y}^GC${Math.floor(Math.min(w, h) / 2)},2^FS\n`;
    }
  }

  zpl += "^XZ\n";
  return zpl;
}
