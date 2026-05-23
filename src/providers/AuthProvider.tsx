import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  getAuthToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Authentication provider using AWS Cognito
 * Requirements: 12.4
 * 
 * Note: This is a basic implementation structure.
 * Full Cognito integration would require AWS Amplify or direct Cognito SDK usage.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing session on mount
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      // TODO: Implement actual Cognito session check
      // For now, check localStorage for demo purposes
      const storedUser = localStorage.getItem('lingolocal-user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Failed to check auth status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      // TODO: Implement actual Cognito authentication
      // This is a placeholder implementation
      console.log('Login attempt:', email);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const mockUser: User = {
        id: 'user-' + Date.now(),
        email,
        name: email.split('@')[0],
      };
      
      setUser(mockUser);
      localStorage.setItem('lingolocal-user', JSON.stringify(mockUser));
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      // TODO: Implement actual Cognito sign out
      setUser(null);
      localStorage.removeItem('lingolocal-user');
      localStorage.removeItem('lingolocal-auth-token');
      
      // Clear sensitive cached data per requirement 12.6
      localStorage.removeItem('lingolocal-query-cache');
    } catch (error) {
      console.error('Logout failed:', error);
      throw error;
    }
  };

  const getAuthToken = async (): Promise<string | null> => {
    try {
      // TODO: Implement actual Cognito token retrieval
      // For now, return a mock token if user is authenticated
      if (user) {
        const token = localStorage.getItem('lingolocal-auth-token');
        return token || 'mock-token-' + user.id;
      }
      return null;
    } catch (error) {
      console.error('Failed to get auth token:', error);
      return null;
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    getAuthToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to access authentication context
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
