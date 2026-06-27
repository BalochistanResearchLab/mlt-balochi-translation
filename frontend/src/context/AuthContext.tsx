import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import apiClient from '../api/axios'; // Assuming apiClient is configured for token handling
import { jwtDecode } from 'jwt-decode'; // You'll need to install this: npm install jwt-decode

interface User {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  role: string; // e.g., "user", "validator", "admin"
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      try {
        const decoded: any = jwtDecode(storedToken);
        // Check if token is expired
        if (decoded.exp * 1000 > Date.now()) {
          setToken(storedToken);
          setIsAuthenticated(true);
          // Fetch user details or decode from token if available
          // For now, we'll just set a placeholder user based on decoded token
          setUser({
            id: decoded.user_id || 0, // Assuming user_id is in token payload
            username: decoded.sub,
            email: decoded.email || '', // Assuming email is in token payload
            is_active: true, // Assuming active if token is valid
            role: decoded.role || 'user', // Assuming role is in token payload
          });
          apiClient.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
        } else {
          console.log('Token expired');
          localStorage.removeItem('token');
        }
      } catch (error) {
        console.error('Failed to decode token:', error);
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  const login = (newToken: string) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setIsAuthenticated(true);
    try {
      const decoded: any = jwtDecode(newToken);
      setUser({
        id: decoded.user_id || 0,
        username: decoded.sub,
        email: decoded.email || '',
        is_active: true,
        role: decoded.role || 'user',
      });
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    } catch (error) {
      console.error('Failed to decode new token:', error);
      setUser(null);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setIsAuthenticated(false);
    setUser(null);
    delete apiClient.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, token, loading, login, logout }}>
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