// src/Context/UserContext.js
import React, { createContext, useState, useContext, useEffect } from "react";

// Create the context
const UserContext = createContext();

// Custom hook to use the UserContext
export const useUser = () => {
  return useContext(UserContext);
};

const TOKEN_STORAGE_KEY = "chatapp_token";

// UserProvider component
export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ischatsection, setIschatsection] = useState(false);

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

  const setToken = (nextToken) => {
    setTokenState(nextToken);
    if (nextToken) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      return;
    }
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  };

  return (
    <UserContext.Provider
      value={{
        user,
        setUser,
        setToken,
        token,
        loading,
        setIschatsection,
        ischatsection,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};
