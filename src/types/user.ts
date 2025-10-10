// User type definitions for the Strandly application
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
  lastLogin?: string;
  role?: string;
  status?: string;
  directusId?: string;
  profileLoaded?: boolean;
  token?: string;
}

// Extended user interface for authentication
export interface AuthUser extends User {
  token: string;
  refreshToken?: string;
  expiresAt?: number;
}

// User profile data for forms
export interface UserProfileData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  location?: string;
  avatar?: string;
  bio?: string;
}

// User preferences
export interface UserPreferences {
  notifications: {
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'private' | 'friends';
    dataSharing: 'full' | 'limited' | 'none';
  };
  language: string;
  timezone: string;
}


