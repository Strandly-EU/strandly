import { logger } from '@/utils/logger';

import { useSecureAuth } from '../contexts/SecureAuthContext';

// Secure API endpoints
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Rate limiting configuration
const RATE_LIMIT_CONFIG = {
  maxRequests: 100,
  windowMs: 60000, // 1 minute
  requests: new Map<string, { count: number; resetTime: number }>(),
};

// Check rate limit
const checkRateLimit = (userId: string): boolean => {
  const now = Date.now();
  const userLimit = RATE_LIMIT_CONFIG.requests.get(userId);
  
  if (!userLimit || now > userLimit.resetTime) {
    RATE_LIMIT_CONFIG.requests.set(userId, { count: 1, resetTime: now + RATE_LIMIT_CONFIG.windowMs });
    return true;
  }
  
  if (userLimit.count >= RATE_LIMIT_CONFIG.maxRequests) {
    return false;
  }
  
  userLimit.count++;
  return true;
};

// Secure API call with authentication and rate limiting
export const secureApiCall = async (
  endpoint: string,
  options: RequestInit = {},
  userId?: string
): Promise<any> => {
  // Check rate limit
  if (userId && !checkRateLimit(userId)) {
    throw new Error('Rate limit exceeded. Please try again later.');
  }

  const token = localStorage.getItem('session_token');
  
  if (!token) {
    throw new Error('Authentication required');
  }

  const url = `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-Requested-With': 'XMLHttpRequest',
      'X-User-ID': userId || '',
      ...options.headers,
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('session_token');
      window.location.href = '/login';
      throw new Error('Authentication required');
    }
    
    if (response.status === 403) {
      throw new Error('Insufficient permissions');
    }
    
    if (response.status === 429) {
      throw new Error('Rate limit exceeded. Please try again later.');
    }
    
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }

  return response.json();
};

// Secure stylist data fetching with proper permissions
export const fetchSecureStylists = async (userId: string, filters: any = {}): Promise<any[]> => {
  const queryParams = new URLSearchParams();
  
  // Add filters
  if (filters.location) {
    queryParams.append('location', filters.location);
  }
  if (filters.services) {
    queryParams.append('services', filters.services.join(','));
  }
  if (filters.rating) {
    queryParams.append('rating', filters.rating.toString());
  }
  if (filters.priceRange) {
    queryParams.append('price_range', filters.priceRange);
  }

  const endpoint = `/api/stylists?${queryParams.toString()}`;
  
  return secureApiCall(endpoint, {
    method: 'GET',
  }, userId);
};

// Secure stylist profile fetching
export const fetchSecureStylist = async (stylistId: string, userId: string): Promise<any> => {
  return secureApiCall(`/api/stylists/${stylistId}`, {
    method: 'GET',
  }, userId);
};

// Secure user profile fetching
export const fetchSecureUserProfile = async (userId: string): Promise<any> => {
  return secureApiCall(`/api/user/profile`, {
    method: 'GET',
  }, userId);
};

// Secure user profile update
export const updateSecureUserProfile = async (userId: string, updates: any): Promise<any> => {
  return secureApiCall(`/api/user/profile`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  }, userId);
};

// Secure appointment booking
export const bookSecureAppointment = async (userId: string, appointmentData: any): Promise<any> => {
  return secureApiCall(`/api/appointments`, {
    method: 'POST',
    body: JSON.stringify(appointmentData),
  }, userId);
};

// Secure appointment fetching
export const fetchSecureAppointments = async (userId: string, filters: any = {}): Promise<any[]> => {
  const queryParams = new URLSearchParams();
  
  if (filters.status) {
    queryParams.append('status', filters.status);
  }
  if (filters.stylistId) {
    queryParams.append('stylist_id', filters.stylistId);
  }
  if (filters.dateFrom) {
    queryParams.append('date_from', filters.dateFrom);
  }
  if (filters.dateTo) {
    queryParams.append('date_to', filters.dateTo);
  }

  const endpoint = `/api/appointments?${queryParams.toString()}`;
  
  return secureApiCall(endpoint, {
    method: 'GET',
  }, userId);
};

// Secure appointment update
export const updateSecureAppointment = async (appointmentId: string, userId: string, updates: any): Promise<any> => {
  return secureApiCall(`/api/appointments/${appointmentId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  }, userId);
};

// Secure appointment cancellation
export const cancelSecureAppointment = async (appointmentId: string, userId: string): Promise<any> => {
  return secureApiCall(`/api/appointments/${appointmentId}/cancel`, {
    method: 'POST',
  }, userId);
};

// Secure review creation
export const createSecureReview = async (userId: string, reviewData: any): Promise<any> => {
  return secureApiCall(`/api/reviews`, {
    method: 'POST',
    body: JSON.stringify(reviewData),
  }, userId);
};

// Secure review fetching
export const fetchSecureReviews = async (stylistId: string, userId: string): Promise<any[]> => {
  return secureApiCall(`/api/stylists/${stylistId}/reviews`, {
    method: 'GET',
  }, userId);
};

// Secure file upload
export const uploadSecureFile = async (userId: string, file: File, type: 'avatar' | 'portfolio' | 'cover'): Promise<any> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);
  
  return secureApiCall(`/api/upload`, {
    method: 'POST',
    body: formData,
    headers: {
      // Don't set Content-Type for FormData
    },
  }, userId);
};

// Secure data validation
export const validateSecureData = (data: any, schema: any): boolean => {
  try {
    // Basic validation - in production, use a proper validation library like Zod
    if (!data || typeof data !== 'object') {
      return false;
    }
    
    // Check required fields
    for (const [key, rules] of Object.entries(schema)) {
      if ((rules as any).required && !data[key]) {
        return false;
      }
      
      if (data[key] && (rules as any).type && typeof data[key] !== (rules as any).type) {
        return false;
      }
      
      if (data[key] && (rules as any).minLength && data[key].length < (rules as any).minLength) {
        return false;
      }
      
      if (data[key] && (rules as any).maxLength && data[key].length > (rules as any).maxLength) {
        return false;
      }
    }
    
    return true;
  } catch (error) {
    logger.error('Data validation failed:', error);
    return false;
  }
};

// Data sanitization
export const sanitizeData = (data: any): any => {
  if (typeof data === 'string') {
    // Remove potentially dangerous characters
    return data
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<[^>]*>/g, '')
      .trim();
  }
  
  if (Array.isArray(data)) {
    return data.map(sanitizeData);
  }
  
  if (data && typeof data === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(data)) {
      sanitized[key] = sanitizeData(value);
    }
    return sanitized;
  }
  
  return data;
};

// Audit logging
export const logAuditEvent = async (userId: string, action: string, resourceType: string, resourceId: string, oldValues?: any, newValues?: any): Promise<void> => {
  try {
    await secureApiCall('/api/audit/log', {
      method: 'POST',
      body: JSON.stringify({
        action,
        resource_type: resourceType,
        resource_id: resourceId,
        old_values: oldValues,
        new_values: newValues,
        ip_address: await getClientIP(),
        user_agent: navigator.userAgent,
      }),
    }, userId);
  } catch (error) {
    logger.error('Audit logging failed:', error);
  }
};

// Get client IP (simplified)
const getClientIP = async (): Promise<string> => {
  try {
    const response = await fetch('https://api.ipify.org?format=json');
    const data = await response.json();
    return data.ip;
  } catch (error) {
    return 'unknown';
  }
};

// Export secure API hooks
export const useSecureStylists = () => {
  const { user } = useSecureAuth();
  
  return {
    fetchStylists: (filters: any) => fetchSecureStylists(user?.id || '', filters),
    fetchStylist: (stylistId: string) => fetchSecureStylist(stylistId, user?.id || ''),
  };
};

export const useSecureAppointments = () => {
  const { user } = useSecureAuth();
  
  return {
    fetchAppointments: (filters: any) => fetchSecureAppointments(user?.id || '', filters),
    bookAppointment: (data: any) => bookSecureAppointment(user?.id || '', data),
    updateAppointment: (id: string, updates: any) => updateSecureAppointment(id, user?.id || '', updates),
    cancelAppointment: (id: string) => cancelSecureAppointment(id, user?.id || ''),
  };
};

export const useSecureUser = () => {
  const { user } = useSecureAuth();
  
  return {
    fetchProfile: () => fetchSecureUserProfile(user?.id || ''),
    updateProfile: (updates: any) => updateSecureUserProfile(user?.id || '', updates),
  };
};
