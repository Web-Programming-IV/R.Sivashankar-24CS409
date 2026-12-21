import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getStoredToken, setStoredToken } from "../api/client";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    if (!getStoredToken()) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await api.get("/notifications/unread-count");
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore transient error
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await api.get("/auth/me");
      setUser(data.user);
      refreshUnreadCount();
      return data.user;
    } catch {
      setStoredToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const loginAdmin = async (email, password) => {
    const data = await api.post("/auth/admin/login", { email, password });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshUnreadCount();
    return data.user;
  };

  const registerAdmin = async (payload) => {
    const data = await api.post("/auth/admin/register", payload);
    setStoredToken(data.token);
    setUser(data.user);
    await refreshUnreadCount();
    return data.user;
  };

  const loginStudent = async (identifier, password) => {
    const data = await api.post("/auth/student/login", { identifier, password });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshUnreadCount();
    return data.user;
  };

  const registerStudent = async (payload) => {
    const data = await api.post("/auth/student/register", payload);
    setStoredToken(data.token);
    setUser(data.user);
    await refreshUnreadCount();
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(user),
        loading,
        unreadCount,
        setUnreadCount,
        refreshUnreadCount,
        refreshUser,
        loginAdmin,
        registerAdmin,
        loginStudent,
        registerStudent,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
