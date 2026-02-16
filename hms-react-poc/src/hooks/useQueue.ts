import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queueApi } from "@/api/modules";
import { toast } from "sonner";

export interface QueueToken {
  id: string;
  token_number: string;
  patient_name: string | null;
  department: string | null;
  priority: string;
  status: string;
  issued_at: string;
  counter: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string;
  modified_by?: string;
}

export const useQueueTokens = () =>
  useQuery({
    queryKey: ["queue_tokens"],
    queryFn: () => queueApi.list() as Promise<QueueToken[]>,
  });

export const useCreateQueueToken = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: Omit<QueueToken, "id" | "created_at" | "updated_at" | "created_by" | "modified_by">) =>
      queueApi.create(token),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["queue_tokens"] }); toast.success("Token issued"); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUpdateQueueToken = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }: Partial<QueueToken> & { id: string }) =>
      queueApi.update(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["queue_tokens"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
};
