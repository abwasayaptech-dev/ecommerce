import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { TOKEN_STORAGE_KEY } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Verify persisted token on initial load
  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      if (!token) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        if (data?.user?.role !== 'admin') {
          logout();
        } else if (isMounted) {
          setUser(data.user);
        }
      } catch {
        if (isMounted) logout();
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    verifySession();

    return () => {
      isMounted = false;
    };
  }, [token, logout]);

  // Listen for 401 unauthorized events from Axios interceptor
  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('hb:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('hb:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });

    if (!data?.token || !data?.user) {
      throw new Error('Unexpected response from server');
    }

    if (data.user.role !== 'admin') {
      throw new Error('Access denied. Admin privileges are required.');
    }

    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const updateToken = useCallback((newToken) => {
    if (!newToken) return;
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(token && user && user.role === 'admin'),
    login,
    logout,
    updateToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
