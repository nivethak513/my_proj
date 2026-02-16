/**
 * HMS API Client — Base HTTP client with JWT injection.
 * Replaces all direct Supabase calls.
 */

const API_URL = import.meta.env.VITE_API_URL || "";

// ── Token Management ────────────────────────

export function getAccessToken(): string | null {
    return localStorage.getItem("hms_access_token");
}

export function getRefreshToken(): string | null {
    return localStorage.getItem("hms_refresh_token");
}

export function setTokens(access: string, refresh: string): void {
    localStorage.setItem("hms_access_token", access);
    localStorage.setItem("hms_refresh_token", refresh);
}

export function clearTokens(): void {
    localStorage.removeItem("hms_access_token");
    localStorage.removeItem("hms_refresh_token");
}

// ── Core Request Function ───────────────────

async function refreshAccessToken(): Promise<string | null> {
    const refresh = getRefreshToken();
    if (!refresh) return null;

    try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: refresh }),
        });
        if (!res.ok) {
            clearTokens();
            return null;
        }
        const data = await res.json();
        setTokens(data.access_token, data.refresh_token);
        return data.access_token;
    } catch {
        clearTokens();
        return null;
    }
}

export async function apiRequest<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    let token = getAccessToken();

    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string>),
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    let res = await fetch(`${API_URL}${path}`, {
        ...options,
        headers,
    });

    // If 401, try to refresh token
    if (res.status === 401 && token) {
        const newToken = await refreshAccessToken();
        if (newToken) {
            headers["Authorization"] = `Bearer ${newToken}`;
            res = await fetch(`${API_URL}${path}`, { ...options, headers });
        } else {
            clearTokens();
            window.location.href = "/auth";
            throw new Error("Session expired");
        }
    }

    if (!res.ok) {
        const errorData = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(errorData.detail || `HTTP ${res.status}`);
    }

    // Handle 204 No Content
    if (res.status === 204) return {} as T;

    return res.json();
}

// ── Convenience Methods ─────────────────────

export const api = {
    get: <T>(path: string) => apiRequest<T>(path),

    post: <T>(path: string, body?: unknown) =>
        apiRequest<T>(path, {
            method: "POST",
            body: body ? JSON.stringify(body) : undefined,
        }),

    put: <T>(path: string, body?: unknown) =>
        apiRequest<T>(path, {
            method: "PUT",
            body: body ? JSON.stringify(body) : undefined,
        }),

    patch: <T>(path: string, body?: unknown) =>
        apiRequest<T>(path, {
            method: "PATCH",
            body: body ? JSON.stringify(body) : undefined,
        }),

    delete: <T>(path: string) =>
        apiRequest<T>(path, { method: "DELETE" }),

    upload: async <T>(path: string, file: File, fieldName = "file"): Promise<T> => {
        const token = getAccessToken();
        const formData = new FormData();
        formData.append(fieldName, file);

        const res = await fetch(`${API_URL}${path}`, {
            method: "POST",
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: formData,
        });

        if (!res.ok) {
            const err = await res.json().catch(() => ({ detail: res.statusText }));
            throw new Error(err.detail || `HTTP ${res.status}`);
        }
        return res.json();
    },
};
