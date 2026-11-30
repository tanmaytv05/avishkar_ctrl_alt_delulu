/**
 * Auth context – manages user state, login, register, logout.
 */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('agriconnect_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('agriconnect_token'));
  const [loading, setLoading] = useState(false);

  // Persist changes
  useEffect(() => {
    if (user) localStorage.setItem('agriconnect_user', JSON.stringify(user));
    else localStorage.removeItem('agriconnect_user');
  }, [user]);

  useEffect(() => {
    if (token) localStorage.setItem('agriconnect_token', token);
    else localStorage.removeItem('agriconnect_token');
  }, [token]);

  const register = useCallback(async (data) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', data);
      setUser(res.data.data.user);
      setToken(res.data.data.token);
      return res.data;
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (data) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', data);
      setUser(res.data.data.user);
      setToken(res.data.data.token);
      return res.data;
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyOtp = useCallback(async (data) => {
    const res = await api.post('/auth/verify-otp', data);
    setUser(res.data.data.user);
    setToken(res.data.data.token);
    return res.data;
  }, []);

  const sendOtp = useCallback(async (mobile) => {
    const res = await api.post('/auth/send-otp', { mobile });
    return res.data;
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser((prev) => ({ ...prev, ...updatedUser }));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('agriconnect_token');
    localStorage.removeItem('agriconnect_user');
  }, []);

  const fetchMe = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
    } catch {
      logout();
    }
  }, [token, logout]);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token,
    register,
    login,
    verifyOtp,
    sendOtp,
    updateUser,
    logout,
    fetchMe,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
