import type { User } from "@/types/users";

export class UserResolver {
  private static userMap: Map<string, User> = new Map();
  private static initialized = false;

  static initialize(users: User[]) {
    users.forEach((u) => {
      if (u.id) this.userMap.set(u.id, u);
      if (u.user_id) this.userMap.set(u.user_id, u);
    });
    this.initialized = true;
  }

  static resolveUserName(userId: string | null | undefined): string {
    if (!userId) return "Unknown";
    const user = this.userMap.get(userId);
    if (user) return user.email || user.name || "Unknown";
    if (this.userMap.size === 0 && !this.initialized) return "Loading...";
    return userId;
  }
}
