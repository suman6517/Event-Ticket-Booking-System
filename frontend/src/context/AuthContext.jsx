import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { fetchCurrentUser } from "../api/auth";
import {
  clearSession,
  getStoredUser,
  getToken,
  setStoredUser,
  setToken,
} from "../utils/tokenStorage";

export const AuthContext = createContext(null);

/**
 * Holds authentication state for the app shell.
 *
 * On mount, any saved token is verified against GET /auth/me and the user
 * (including role) is refreshed from that backend response — client-stored
 * user data is only a pre-verification cache. A 401 clears the invalid
 * session; transient/network failures keep it. `isLoading` covers the
 * restore window so route guards don't flash-redirect on refresh.
 * Concurrent duplicate verifications are deduped in api/auth.js.
 */
export const AuthProvider = ({ children }) => {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUserState] = useState(() => getStoredUser());
  const [isLoading, setIsLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    const storedToken = getToken();

    if (!storedToken) {
      setIsLoading(false);
      return undefined;
    }

    let cancelled = false;

    fetchCurrentUser()
      .then((currentUser) => {
        if (cancelled) return;
        setStoredUser(currentUser);
        setTokenState(storedToken);
        setUserState(currentUser);
      })
      .catch((error) => {
        if (cancelled) return;

        if (error.response?.status === 401) {
          clearSession();
          setTokenState(null);
          setUserState(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const setSession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setStoredUser(nextUser);
    setTokenState(nextToken || null);
    setUserState(nextUser || null);
    setIsLoading(false);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setTokenState(null);
    setUserState(null);
    setIsLoading(false);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      isAdmin: user?.role === "ADMIN",
      isLoading,
      setSession,
      logout,
    }),
    [token, user, isLoading, setSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
