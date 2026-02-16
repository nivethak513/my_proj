import type { LocalLogItem, PrinterMeta } from "@/types/printing";

const META_KEY = "printing-printers-meta-v1";
const LOGS_KEY = "printing-printer-logs-v1";
const SERVER_URL_KEY = "printing-print-server-url";
const META_KEY_OLD = "legacy-printers-meta-v1";
const LOGS_KEY_OLD = "legacy-printer-logs-v1";
const SERVER_URL_KEY_OLD = "legacy-print-server-url";

type PrinterMetaMap = Record<string, PrinterMeta>;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getPrinterMetaMap(): PrinterMetaMap {
  if (typeof window === "undefined") return {};
  const current = window.localStorage.getItem(META_KEY);
  if (current) return safeParse<PrinterMetaMap>(current, {});
  const old = window.localStorage.getItem(META_KEY_OLD);
  if (!old) return {};
  const migrated = safeParse<PrinterMetaMap>(old, {});
  window.localStorage.setItem(META_KEY, JSON.stringify(migrated));
  return migrated;
}

export function setPrinterMeta(printerId: string, meta: PrinterMeta) {
  if (typeof window === "undefined") return;
  const current = getPrinterMetaMap();
  current[printerId] = meta;
  window.localStorage.setItem(META_KEY, JSON.stringify(current));
}

export function getPrinterMeta(printerId: string): PrinterMeta {
  return getPrinterMetaMap()[printerId] || { port: "9100", description: "" };
}

export function removePrinterMeta(printerId: string) {
  if (typeof window === "undefined") return;
  const current = getPrinterMetaMap();
  delete current[printerId];
  window.localStorage.setItem(META_KEY, JSON.stringify(current));
}

export function getServerUrl(): string {
  if (typeof window === "undefined") return "http://localhost:17890";
  const current = window.localStorage.getItem(SERVER_URL_KEY);
  if (current) return current;
  const old = window.localStorage.getItem(SERVER_URL_KEY_OLD);
  if (old) {
    window.localStorage.setItem(SERVER_URL_KEY, old);
    return old;
  }
  return "http://localhost:17890";
}

export function setServerUrl(url: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SERVER_URL_KEY, url);
}

export function getPrinterLogs(): LocalLogItem[] {
  if (typeof window === "undefined") return [];
  const current = window.localStorage.getItem(LOGS_KEY);
  if (current) return safeParse<LocalLogItem[]>(current, []);
  const old = window.localStorage.getItem(LOGS_KEY_OLD);
  if (!old) return [];
  const migrated = safeParse<LocalLogItem[]>(old, []);
  window.localStorage.setItem(LOGS_KEY, JSON.stringify(migrated));
  return migrated;
}

export function pushPrinterLog(log: Omit<LocalLogItem, "id" | "recorded_at">) {
  if (typeof window === "undefined") return;
  const next: LocalLogItem = {
    id: crypto.randomUUID(),
    recorded_at: new Date().toISOString(),
    ...log,
  };
  const logs = getPrinterLogs();
  logs.unshift(next);
  window.localStorage.setItem(LOGS_KEY, JSON.stringify(logs.slice(0, 1000)));
}

export function deletePrinterLogs(ids: string[]) {
  if (typeof window === "undefined") return;
  const idSet = new Set(ids);
  const logs = getPrinterLogs().filter((l) => !idSet.has(l.id));
  window.localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
}

export function clearPrinterLogs() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOGS_KEY, JSON.stringify([]));
}
