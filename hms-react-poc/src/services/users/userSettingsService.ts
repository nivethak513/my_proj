const PREFIX = "users-page";

export const userSettingsService = {
  getSelectedUserId(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(`${PREFIX}-selectedUserId`);
  },
  saveSelectedUserId(userId: string | null) {
    if (typeof window === "undefined") return;
    if (!userId) {
      window.localStorage.removeItem(`${PREFIX}-selectedUserId`);
      return;
    }
    window.localStorage.setItem(`${PREFIX}-selectedUserId`, userId);
  },
  getLeftPanelWidth(defaultValue = 50): number {
    if (typeof window === "undefined") return defaultValue;
    const raw = Number(window.localStorage.getItem(`${PREFIX}-leftPanelWidth`));
    if (Number.isNaN(raw)) return defaultValue;
    return Math.min(80, Math.max(20, raw));
  },
  saveLeftPanelWidth(width: number) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(`${PREFIX}-leftPanelWidth`, String(Math.min(80, Math.max(20, width))));
  },
};
