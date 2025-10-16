import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { getToken, removeToken, removeUser } from '../services/storage';
import { getParameters } from '../services/api';

interface AuthContextType {
  isAuthenticated: boolean | null;
  hasParameters: boolean | null;
  checkAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [hasParameters, setHasParameters] = useState<boolean | null>(null);

  useEffect(() => {
    checkAuth();

    // Re-check auth when app comes to foreground
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        checkAuth();
      }
    });

    return () => {
      subscription?.remove();
    };
  }, []);

  const checkAuth = async () => {
    const token = await getToken();
    setIsAuthenticated(!!token);
    
    // If authenticated, check if user has parameters
    if (token) {
      try {
        const response = await getParameters();
        const hasParams = response.parameters && Object.keys(response.parameters).length > 0;
        setHasParameters(hasParams);
      } catch (error) {
        // If we can't fetch parameters, assume they don't have any
        setHasParameters(false);
      }
    } else {
      setHasParameters(null);
    }
  };

  const logout = async () => {
    console.log('Logout called - clearing auth data');
    
    try {
      // Remove token and user data from storage
      await removeToken();
      await removeUser();
      
      console.log('Auth data cleared from storage');
      
      // Clear auth state
      setIsAuthenticated(false);
      setHasParameters(null);
      
      // Force page reload on web to clear all state
      if (Platform.OS === 'web') {
        console.log('Web platform detected - reloading page');
        setTimeout(() => {
          window.location.href = '/';
        }, 100);
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, hasParameters, checkAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

