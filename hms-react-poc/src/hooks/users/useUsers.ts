import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services/users/userService";

export const useUsers = () => {
  return useQuery({
    queryKey: ["users"],
    queryFn: () => userService.fetchUsers(),
    staleTime: 30 * 1000,
    gcTime: 30 * 60 * 1000,
  });
};
