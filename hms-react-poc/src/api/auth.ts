/**
 * Auth API — login, register, logout, refresh, me
 */
import { api, setTokens, clearTokens } from "./client";

export interface TokenResponse {
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
}

export interface UserInfo {
    id: string;
    user_id: string | null;
    email: string;
    name: string;
    role: string | null;
    status: string;
    employee_id: string | null;
    hospital_ids: string[] | null;
    department_ids: string[] | null;
    permissions: Record<string, any> | null;
    avatar_url: string | null;
    display_name: string | null;
}

export const authApi = {
    login: async (email: string, password: string): Promise<TokenResponse> => {
        const data = await api.post<TokenResponse>("/auth/login", { email, password });
        setTokens(data.access_token, data.refresh_token);
        return data;
    },

    register: async (payload: {
        email: string;
        password: string;
        name: string;
        role?: string;
    }): Promise<TokenResponse> => {
        const data = await api.post<TokenResponse>("/auth/register", payload);
        setTokens(data.access_token, data.refresh_token);
        return data;
    },

    me: (): Promise<UserInfo> => api.get<UserInfo>("/auth/me"),

    logout: async (): Promise<void> => {
        try {
            await api.post("/auth/logout");
        } finally {
            clearTokens();
        }
    },
};
