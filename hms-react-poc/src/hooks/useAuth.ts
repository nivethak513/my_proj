/**
 * useAuth hook — FastAPI JWT-based authentication.
 * Drop-in replacement for the Supabase Auth version.
 * All existing consumers continue to work via the same interface.
 */
import { useState, useEffect, useCallback } from "react";
import { authApi } from "@/api/auth";
import type { UserInfo } from "@/api/auth";
import { getAccessToken, clearTokens } from "@/api/client";

export interface AuthState {
  session: { user: { id: string; email: string } } | null;
  user: {
    id: string;
    email?: string;
    user_metadata?: {
      display_name?: string;
      avatar_url?: string | null;
    };
  } | null;
  isLoading: boolean;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    session: null,
    user: null,
    isLoading: true,
  });
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

  // Check for existing session on mount
  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setAuthState({ session: null, user: null, isLoading: false });
      return;
    }

    authApi
      .me()
      .then((info) => {
        setUserInfo(info);
        setAuthState({
          session: { user: { id: info.id, email: info.email } },
          user: {
            id: info.id,
            email: info.email,
            user_metadata: {
              display_name: info.display_name || info.name,
              avatar_url: info.avatar_url,
            },
          },
          isLoading: false,
        });
      })
      .catch(() => {
        clearTokens();
        setAuthState({ session: null, user: null, isLoading: false });
      });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await authApi.login(email, password);
    const info = await authApi.me();
    setUserInfo(info);
    setAuthState({
      session: { user: { id: info.id, email: info.email } },
      user: {
        id: info.id,
        email: info.email,
        user_metadata: {
          display_name: info.display_name || info.name,
          avatar_url: info.avatar_url,
        },
      },
      isLoading: false,
    });
    return { session: { user: { id: info.id, email: info.email } } };
  }, []);

  const signOut = useCallback(async () => {
    await authApi.logout();
    setUserInfo(null);
    setAuthState({ session: null, user: null, isLoading: false });
  }, []);

  return {
    ...authState,
    userInfo,
    signIn,
    signOut,
  };
}
