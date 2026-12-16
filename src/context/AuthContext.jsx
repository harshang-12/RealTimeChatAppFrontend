import { useState, useEffect, useCallback } from "react";
import { AuthContext } from "@/context/authContextObject";
import { TOKEN_STORAGE_KEY } from "@/lib/api";

const THEME_STORAGE_KEY = "chatapp_theme";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isChatSection, setIsChatSection] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [latestNotification, setLatestNotification] = useState(null);
  const [theme, setTheme] = useState(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    try {
      const storedToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);
      if (storedToken) {
        setTokenState(storedToken);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const setToken = useCallback((nextToken) => {
    setTokenState(nextToken);
    if (nextToken) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      return;
    }
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    setIsChatSection(false);
    setUnreadNotifications(0);
    setLatestNotification(null);
  }, [setToken]);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        token,
        setToken,
        loading,
        isChatSection,
        setIsChatSection,
        unreadNotifications,
        setUnreadNotifications,
        latestNotification,
        setLatestNotification,
        theme,
        toggleTheme,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
