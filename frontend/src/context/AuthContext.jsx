import { createContext, useCallback, useMemo, useState } from "react";

import {
  clearSession,
  getStoredUser,
  getToken,
  setStoredUser,
  setToken,
} from "../utils/tokenStorage";

export const AuthContext = createContext(null);

/**
 * Holds authentication state for the app shell. Token/user are hydrated from
 * localStorage so a page reload keeps the session. Login/register API calls
 * will plug into setSession in the integration stage; this provider only
 * owns storage + state.
 */
export const AuthProvider = ({ children }) => {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUserState] = useState(() => getStoredUser());

  const setSession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setStoredUser(nextUser);
    setTokenState(nextToken || null);
    setUserState(nextUser || null);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setTokenState(null);
    setUserState(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      isAdmin: user?.role === "ADMIN",
      setSession,
      logout,
    }),
    [token, user, setSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
