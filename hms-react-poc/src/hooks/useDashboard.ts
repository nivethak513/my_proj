import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/api/modules";

export const useDashboardStats = () =>
  useQuery({
    queryKey: ["dashboard_stats"],
    queryFn: async () => {
      const data = await dashboardApi.stats();
      return {
        totalPatients: data.total_patients ?? 0,
        activeVisits: data.active_visits ?? 0,
        queueNow: data.queue_tokens ?? 0,
        labOrdersToday: data.lab_orders ?? 0,
        pendingBills: data.pending_bills ?? 0,
      };
    },
    refetchInterval: 30000,
  });

export const useRecentActivity = () =>
  useQuery({
    queryKey: ["recent_activity"],
    queryFn: () => dashboardApi.activity(),
    refetchInterval: 15000,
  });
