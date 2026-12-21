import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('campusplus_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('campusplus_token') || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifyUser = async () => {
      if (token) {
        try {
          const res = await api.get('/auth/me');
          if (res.data.success) {
            setUser(res.data.user);
            localStorage.setItem('campusplus_user', JSON.stringify(res.data.user));
          }
        } catch (error) {
          console.warn('Auth token verification failed:', error.message);
          if (error.response?.status === 401) {
            setUser(null);
            setToken('');
            localStorage.removeItem('campusplus_token');
            localStorage.removeItem('campusplus_user');
          }
        }
      }
      setLoading(false);
    };

    verifyUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      setUser(res.data.user);
      setToken(res.data.token);
      localStorage.setItem('campusplus_token', res.data.token);
      localStorage.setItem('campusplus_user', JSON.stringify(res.data.user));
    }
    return res.data;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    if (res.data.success) {
      setUser(res.data.user);
      setToken(res.data.token);
      localStorage.setItem('campusplus_token', res.data.token);
      localStorage.setItem('campusplus_user', JSON.stringify(res.data.user));
    }
    return res.data;
  };

  const logout = () => {
    setUser(null);
    setToken('');
    localStorage.removeItem('campusplus_token');
    localStorage.removeItem('campusplus_user');
  };

  const switchDemoRole = async (targetRole, email) => {
    try {
      const res = await api.post('/auth/switch-role', { targetRole, email });
      if (res.data.success) {
        setUser(res.data.user);
        setToken(res.data.token);
        localStorage.setItem('campusplus_token', res.data.token);
        localStorage.setItem('campusplus_user', JSON.stringify(res.data.user));
        return res.data;
      }
      return res.data;
    } catch (err) {
      console.error('Failed to switch demo role:', err);
      return { success: false, message: err.response?.data?.message || 'Demo login failed' };
    }
  };

  const hasRole = (...roles) => {
    if (!user) return false;
    const userRole = user.role === 'admin' ? 'super_admin' : user.role;
    const normalized = roles.map(r => (r === 'admin' ? 'super_admin' : r));
    return normalized.includes(userRole);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        switchDemoRole,
        hasRole,
        isAuthenticated: !!user,
        isStudent: user?.role === 'student',
        isTeacher: user?.role === 'teacher',
        isLibrarian: user?.role === 'librarian',
        isCanteenOwner: user?.role === 'canteen_owner',
        isClubAdmin: user?.role === 'club_admin',
        isClubSubAdmin: user?.role === 'club_sub_admin',
        isSuperAdmin: user?.role === 'super_admin' || user?.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
