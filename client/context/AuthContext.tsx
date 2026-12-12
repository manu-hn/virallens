"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { ApiClientError, setUnauthorizedHandler } from "@/lib/api-client";
import { getMeApi, loginApi, signupApi } from "@/lib/api/auth";
import type { LoginRequest, PublicUser, SignupRequest } from "@/types/api";

interface RegisterResult {
  user: PublicUser;
  autoLoggedIn: boolean;
}

interface AuthContextValue {
  user: PublicUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasLoggedOutInSession: boolean;
  login: (payload: LoginRequest) => Promise<PublicUser>;
  register: (payload: SignupRequest) => Promise<RegisterResult>;
  logout: () => void;
  refreshUser: () => Promise<PublicUser | null>;
  clearAuthState: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasLoggedOutInSession, setHasLoggedOutInSession] =
    useState<boolean>(false);

  const router = useRouter();
  const pathname = usePathname();
  const isRedirectingOn401Ref = useRef(false);

  const clearAuthState = useCallback(() => {
    setUser(null);
  }, []);

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    if (isRedirectingOn401Ref.current) {
      return;
    }

    if (pathname !== "/login" && pathname !== "/register") {
      isRedirectingOn401Ref.current = true;
      router.replace("/login?expired=1");
    }
  }, [pathname, router]);

  useEffect(() => {
    isRedirectingOn401Ref.current = false;
  }, [pathname]);

  useEffect(() => {
    setUnauthorizedHandler(handleSessionExpired);
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [handleSessionExpired]);

  const refreshUser = useCallback(async (): Promise<PublicUser | null> => {
    try {
      const currentUser = await getMeApi({ skipUnauthorizedHandler: true });
      setUser(currentUser);
      setHasLoggedOutInSession(false);
      return currentUser;
    } catch (error) {
      if (error instanceof ApiClientError && error.isUnauthorized) {
        setUser(null);
        return null;
      }
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function hydrateSession() {
      try {
        const currentUser = await getMeApi({ skipUnauthorizedHandler: true });
        if (isMounted) {
          setUser(currentUser);
          setHasLoggedOutInSession(false);
        }
      } catch {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void hydrateSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginRequest): Promise<PublicUser> => {
    const loggedInUser = await loginApi(payload);
    setUser(loggedInUser);
    setHasLoggedOutInSession(false);
    return loggedInUser;
  }, []);

  const register = useCallback(
    async (payload: SignupRequest): Promise<RegisterResult> => {
      const createdUser = await signupApi(payload);

      try {
        const loggedInUser = await loginApi({
          email: payload.email,
          password: payload.password,
        });
        setUser(loggedInUser);
        setHasLoggedOutInSession(false);
        return { user: loggedInUser, autoLoggedIn: true };
      } catch {
        // Signup succeeded even if follow-up auto-login could not complete.
        return { user: createdUser, autoLoggedIn: false };
      }
    },
    []
  );

  const logout = useCallback(() => {
    /**
     * BACKEND INTEGRATION DEPENDENCY:
     * `POST /api/auth/logout` does not yet exist on the Express server, so client JS
     * cannot clear the HttpOnly `access_token` cookie directly.
     * For now, we clear frontend AuthContext state and mark the current SPA session
     * as logged out before redirecting to `/login`.
     */
    setUser(null);
    setHasLoggedOutInSession(true);
    router.replace("/login?loggedOut=1");
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user) && !hasLoggedOutInSession,
      hasLoggedOutInSession,
      login,
      register,
      logout,
      refreshUser,
      clearAuthState,
    }),
    [
      user,
      isLoading,
      hasLoggedOutInSession,
      login,
      register,
      logout,
      refreshUser,
      clearAuthState,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
