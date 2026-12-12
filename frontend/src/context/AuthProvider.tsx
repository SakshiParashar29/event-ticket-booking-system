
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import {
    fetchCurrentUser,
    loginUser,
    registerUser,
} from "../api/auth";

import { TOKEN_KEY } from "../api/axios";
import { AuthContext } from "./auth-context";

import type {
    LoginInput,
    RegisterInput,
    User,
} from "../types/auth";

export function AuthProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [user, setUser] = useState<User | null>(null);

    const [token, setToken] = useState<string | null>(() =>
        sessionStorage.getItem(TOKEN_KEY)
    );

    const [loading, setLoading] = useState(Boolean(token));

    // Restore the authenticated user when the page is refreshed.
    useEffect(() => {
        if (!token) return;

        let active = true;

        async function restoreSession() {
            try {
                const currentUser = await fetchCurrentUser();

                if (active) {
                    setUser(currentUser);
                }
            } catch (error) {
                if (!active) return;

                if (
                    typeof error === "object" &&
                    error !== null &&
                    "response" in error &&
                    typeof error.response === "object" &&
                    error.response !== null &&
                    "status" in error.response &&
                    error.response.status === 401
                ) {
                    sessionStorage.removeItem(TOKEN_KEY);
                    setToken(null);
                    setUser(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        void restoreSession();

        return () => {
            active = false;
        };
    }, [token]);

    async function login(input: LoginInput): Promise<User> {
        const result = await loginUser(input);

        sessionStorage.setItem(TOKEN_KEY, result.accessToken);
        setUser(result.user);
        setToken(result.accessToken);

        return result.user;
    }

    async function register(input: RegisterInput): Promise<User> {
        const result = await registerUser(input);

        sessionStorage.setItem(TOKEN_KEY, result.accessToken);
        setUser(result.user);
        setToken(result.accessToken);

        return result.user;
    }

    function logout() {
        sessionStorage.removeItem(TOKEN_KEY);
        setUser(null);
        setToken(null);
        setLoading(false);
    }

    const value = {
        user,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
