import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "@/api/modules";
import { useSettings } from "@/hooks/useSettings";

const DEFAULT_SETTINGS: { key: string; value: string; category: string; description: string }[] = [
  // General
  { key: "date_format", value: "DD/MM/YYYY", category: "general", description: "Application date format" },
  { key: "time_format", value: "HH:mm", category: "general", description: "Application time format" },
  { key: "auto_logout", value: "30", category: "general", description: "Auto logout timeout in minutes" },
  { key: "timezone", value: "Asia/Kolkata", category: "general", description: "Application timezone" },
  // Barcode
  { key: "barcode_format", value: "code128", category: "barcode", description: "Barcode symbology format" },
  { key: "barcode_length", value: "6", category: "barcode", description: "Barcode number padding length" },
  { key: "barcode_prefix", value: "P", category: "barcode", description: "Barcode prefix string" },
  { key: "barcode_separator", value: "-", category: "barcode", description: "Barcode separator character" },
  { key: "barcode_start", value: "1", category: "barcode", description: "Barcode starting sequence number" },
  // Visit Number
  { key: "visit_format", value: "date_based", category: "visit", description: "Visit number format type" },
  { key: "visit_length", value: "8", category: "visit", description: "Visit number padding length" },
  { key: "visit_prefix", value: "V", category: "visit", description: "Visit number prefix string" },
  { key: "visit_separator", value: "-", category: "visit", description: "Visit number separator character" },
  // MRN
  { key: "mrn_format", value: "date_based", category: "mrn", description: "MRN number format type" },
  { key: "mrn_length", value: "6", category: "mrn", description: "MRN number padding length" },
  { key: "mrn_prefix", value: "MRN", category: "mrn", description: "MRN number prefix string" },
  { key: "mrn_separator", value: "-", category: "mrn", description: "MRN separator character" },
  { key: "mrn_start", value: "1", category: "mrn", description: "MRN starting sequence number" },
];

export const useSettingsBackfill = () => {
  const { data: settings = [], isLoading } = useSettings();
  const qc = useQueryClient();
  const backfilled = useRef(false);

  useEffect(() => {
    if (isLoading || backfilled.current) return;

    const existingKeys = new Set(settings.map((s) => s.key));
    const missing = DEFAULT_SETTINGS.filter((d) => !existingKeys.has(d.key));

    if (missing.length === 0) {
      backfilled.current = true;
      return;
    }

    backfilled.current = true;

    (async () => {
      for (const setting of missing) {
        await settingsApi.upsert(setting);
      }
      qc.invalidateQueries({ queryKey: ["application_settings"] });
    })();
  }, [settings, isLoading]);
};
