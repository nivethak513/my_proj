/**
 * useAuth hook — FastAPI JWT-based authentication.
 * Replaces the Supabase Auth version.
 */
import { useState, useEffect, useCallback } from "react";
import { authApi, UserInfo } from "../api/auth";
import { getAccessToken, clearTokens } from "../api/client";

interface AuthState {
    user: UserInfo | null;
    isLoading: boolean;
    isAuthenticated: boolean;
}

export function useAuth() {
    const [authState, setAuthState] = useState<AuthState>({
        user: null,
        isLoading: true,
        isAuthenticated: false,
    });

    // Check for existing session on mount
    useEffect(() => {
        const token = getAccessToken();
        if (!token) {
            setAuthState({ user: null, isLoading: false, isAuthenticated: false });
            return;
        }

        authApi
            .me()
            .then((user) => {
                setAuthState({ user, isLoading: false, isAuthenticated: true });
            })
            .catch(() => {
                clearTokens();
                setAuthState({ user: null, isLoading: false, isAuthenticated: false });
            });
    }, []);

    const signIn = useCallback(
        async (email: string, password: string) => {
            await authApi.login(email, password);
            const user = await authApi.me();
            setAuthState({ user, isLoading: false, isAuthenticated: true });
        },
        []
    );

    const signInWithOAuth = useCallback(async (_provider: string) => {
        // OAuth flow would redirect to FastAPI OAuth endpoint
        // For now, throw an informative error
        throw new Error(
            "OAuth sign-in is being migrated. Please use email/password login."
        );
    }, []);

    const signOut = useCallback(async () => {
        await authApi.logout();
        setAuthState({ user: null, isLoading: false, isAuthenticated: false });
    }, []);

    // Compatibility shim: expose session-like object for ProtectedRoute
    const session = authState.isAuthenticated
        ? {
            user: {
                id: authState.user?.id,
                email: authState.user?.email,
            },
        }
        : null;

    return {
        session,
        user: authState.user
            ? {
                id: authState.user.id,
                email: authState.user.email,
                user_metadata: {
                    display_name: authState.user.display_name || authState.user.name,
                    avatar_url: authState.user.avatar_url,
                },
            }
            : null,
        userInfo: authState.user,
        isLoading: authState.isLoading,
        isAuthenticated: authState.isAuthenticated,
        signIn,
        signInWithOAuth,
        signOut,
    };
}
