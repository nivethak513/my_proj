import { useQuery } from "@tanstack/react-query";
import { usersApi } from "@/api/modules";

/**
 * Fetches all users and returns a lookup map from user ID (UUID) to display name.
 * Use the returned `resolve` function in table cells to convert UUIDs to human-readable names.
 */
export const useUserResolver = () => {
  const { data: userMap = {} } = useQuery({
    queryKey: ["user_resolver_map"],
    queryFn: async () => {
      const users = await usersApi.list();
      const map: Record<string, string> = {};
      for (const u of users ?? []) {
        map[u.id] = u.name;
      }
      return map;
    },
    staleTime: 5 * 60 * 1000, // cache for 5 minutes
  });

  /** Resolve a UUID to a user display name, returns "-" if not found */
  const resolve = (id: string | null | undefined): string => {
    if (!id) return "-";
    return userMap[id] ?? id.slice(0, 8) + "…";
  };

  return { resolve, userMap };
};
