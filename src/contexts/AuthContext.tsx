import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: "stylist" | "client";
  avatar?: string;
  location?: string;
  phone?: string;
  isVerified: boolean;
  createdAt: string;
}

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  refreshUser: () => Promise<void>;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  userType: "stylist" | "client";
  phone?: string;
  location?: string;
  // Stylist specific fields
  specialties?: string[];
  experience?: string;
  bio?: string;
  // Client specific fields
  hairType?: string;
  preferredServices?: string[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // TODO: Implement token validation with backend
        const token = localStorage.getItem("strandly_token");
        if (token) {
          // Simulate API call to validate token and get user data
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // For demo purposes, create a mock user
          // In real implementation, fetch user data from API
          const mockUser: User = {
            id: "1",
            email: "demo@strandly.com",
            firstName: "Demo",
            lastName: "User",
            userType: "client",
            isVerified: true,
            createdAt: new Date().toISOString(),
          };
          
          setUser(mockUser);
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        localStorage.removeItem("strandly_token");
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      // TODO: Implement actual login API call
      console.log("Login attempt:", { email, password });
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock successful login
      const mockUser: User = {
        id: "1",
        email,
        firstName: "Demo",
        lastName: "User",
        userType: "client",
        isVerified: true,
        createdAt: new Date().toISOString(),
      };
      
      // Store token
      localStorage.setItem("strandly_token", "mock_token_123");
      setUser(mockUser);
      
    } catch (error) {
      console.error("Login failed:", error);
      throw new Error("Invalid email or password");
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterData) => {
    setIsLoading(true);
    try {
      // TODO: Implement actual registration API call
      console.log("Registration attempt:", userData);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock successful registration
      const newUser: User = {
        id: Date.now().toString(),
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        userType: userData.userType,
        phone: userData.phone,
        location: userData.location,
        isVerified: false,
        createdAt: new Date().toISOString(),
      };
      
      // Store token
      localStorage.setItem("strandly_token", "mock_token_123");
      setUser(newUser);
      
    } catch (error) {
      console.error("Registration failed:", error);
      throw new Error("Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("strandly_token");
    setUser(null);
  };

  const updateUser = (userData: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...userData } : null);
  };

  const refreshUser = async () => {
    try {
      // TODO: Implement user data refresh from API
      console.log("Refreshing user data...");
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // In real implementation, fetch updated user data from API
      
    } catch (error) {
      console.error("Failed to refresh user data:", error);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    updateUser,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
