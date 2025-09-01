import React, { createContext, useContext, useState, useEffect } from 'react';
import ApiService from '../services/api';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = ApiService.getToken();
      if (token) {
        try {
          const { data, error } = await ApiService.getCurrentUser();
          if (data) {
            setUser(data);
          } else {
            console.error('Failed to fetch current user:', error);
            ApiService.clearToken();
          }
        } catch (err) {
          console.error('Error checking auth:', err);
          ApiService.clearToken();
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    try {
      const { data, error } = await ApiService.login(email, password);
      if (data && data.access_token) {
        ApiService.setToken(data.access_token);
        const { data: userData, error: userError } = await ApiService.getCurrentUser();
        if (userData) {
          setUser(userData);
          return true;
        } else {
          console.error('Failed to fetch user after login:', userError);
          ApiService.clearToken();
          return false;
        }
      } else {
        console.error('Login failed:', error);
        return false;
      }
    } catch (err) {
      console.error('Login API call failed:', err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await ApiService.logout();
      setUser(null);
      ApiService.clearToken();
    } catch (err) {
      console.error('Logout failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};