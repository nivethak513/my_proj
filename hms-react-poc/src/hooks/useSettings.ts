import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "@/api/modules";
import { toast } from "sonner";

export interface AppSetting {
  id: string;
  key: string;
  value: string | null;
  category: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string;
  modified_by?: string;
}

export const useSettings = (category?: string) =>
  useQuery({
    queryKey: ["application_settings", category],
    queryFn: () => settingsApi.list(category) as Promise<AppSetting[]>,
  });

export const useUpsertSetting = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (setting: { key: string; value: string; category: string; description?: string }) =>
      settingsApi.upsert(setting),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["application_settings"] }); toast.success("Setting saved"); },
    onError: (e: Error) => toast.error(e.message),
  });
};
