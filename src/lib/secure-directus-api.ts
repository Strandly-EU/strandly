import { logger } from '@/utils/logger';

import { secureApiCall } from './secure-directus-client';

// Secure API endpoints that replace the insecure Directus calls
export const secureDirectusApi = {
  // Fetch stylists with proper authentication and permissions
  fetchStylists: async (_filters: any = {}) => {
    try {
      return await secureApiCall('/api/stylists', {
        method: 'GET',
      });
    } catch (error) {
      logger.error('Failed to fetch stylists:', error);
      throw error;
    }
  },

  // Fetch individual stylist with authentication
  fetchStylist: async (id: string) => {
    try {
      return await secureApiCall(`/api/stylists/${id}`, {
        method: 'GET',
      });
    } catch (error) {
      logger.error(`Failed to fetch stylist ${id}:`, error);
      throw error;
    }
  },

  // Fetch featured stylists
  fetchFeaturedStylists: async () => {
    try {
      return await secureApiCall('/api/stylists', {
        method: 'GET',
      }).then((stylists: any[]) => 
        stylists.filter(stylist => stylist.is_featured)
      );
    } catch (error) {
      logger.error('Failed to fetch featured stylists:', error);
      throw error;
    }
  },

  // Fetch user profile
  fetchUserProfile: async () => {
    try {
      return await secureApiCall('/api/user/profile', {
        method: 'GET',
      });
    } catch (error) {
      logger.error('Failed to fetch user profile:', error);
      throw error;
    }
  },

  // Update user profile
  updateUserProfile: async (updates: any) => {
    try {
      return await secureApiCall('/api/user/profile', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    } catch (error) {
      logger.error('Failed to update user profile:', error);
      throw error;
    }
  },

  // Fetch appointments
  fetchAppointments: async (filters: any = {}) => {
    try {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
      
      const endpoint = `/api/appointments${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      return await secureApiCall(endpoint, {
        method: 'GET',
      });
    } catch (error) {
      logger.error('Failed to fetch appointments:', error);
      throw error;
    }
  },

  // Book appointment
  bookAppointment: async (appointmentData: any) => {
    try {
      return await secureApiCall('/api/appointments', {
        method: 'POST',
        body: JSON.stringify(appointmentData),
      });
    } catch (error) {
      logger.error('Failed to book appointment:', error);
      throw error;
    }
  },

  // Update appointment
  updateAppointment: async (appointmentId: string, updates: any) => {
    try {
      return await secureApiCall(`/api/appointments/${appointmentId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    } catch (error) {
      logger.error(`Failed to update appointment ${appointmentId}:`, error);
      throw error;
    }
  },

  // Cancel appointment
  cancelAppointment: async (appointmentId: string) => {
    try {
      return await secureApiCall(`/api/appointments/${appointmentId}/cancel`, {
        method: 'POST',
      });
    } catch (error) {
      logger.error(`Failed to cancel appointment ${appointmentId}:`, error);
      throw error;
    }
  },

  // Fetch reviews for a stylist
  fetchReviews: async (stylistId: string) => {
    try {
      return await secureApiCall(`/api/stylists/${stylistId}/reviews`, {
        method: 'GET',
      });
    } catch (error) {
      logger.error(`Failed to fetch reviews for stylist ${stylistId}:`, error);
      throw error;
    }
  },

  // Create review
  createReview: async (reviewData: any) => {
    try {
      return await secureApiCall('/api/reviews', {
        method: 'POST',
        body: JSON.stringify(reviewData),
      });
    } catch (error) {
      logger.error('Failed to create review:', error);
      throw error;
    }
  },

  // Upload file (avatar, portfolio, etc.)
  uploadFile: async (file: File, type: 'avatar' | 'portfolio' | 'cover') => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', type);
      
      return await secureApiCall('/api/upload', {
        method: 'POST',
        body: formData,
        headers: {
          // Don't set Content-Type for FormData
        },
      });
    } catch (error) {
      logger.error('Failed to upload file:', error);
      throw error;
    }
  },
};

// Data validation schemas
export const validationSchemas = {
  stylist: {
    id: { type: 'string', required: true },
    name: { type: 'string', required: false, maxLength: 100 },
    bio: { type: 'string', required: false, maxLength: 1000 },
    location_city: { type: 'string', required: false, maxLength: 100 },
    location_address: { type: 'string', required: false, maxLength: 200 },
    location_country: { type: 'string', required: false, maxLength: 100 },
    ratings: { type: 'number', required: false, min: 1, max: 5 },
    social_instagram: { type: 'string', required: false, maxLength: 100 },
    social_facebook: { type: 'string', required: false, maxLength: 100 },
    social_whatsapp: { type: 'string', required: false, maxLength: 20 },
    social_website: { type: 'string', required: false, maxLength: 200 },
    booking_url: { type: 'string', required: false, maxLength: 200 },
  },
  
  appointment: {
    stylist_id: { type: 'string', required: true },
    service_id: { type: 'string', required: true },
    date: { type: 'string', required: true },
    time: { type: 'string', required: true },
    duration: { type: 'number', required: true, min: 30 },
    notes: { type: 'string', required: false, maxLength: 500 },
    client_name: { type: 'string', required: true, maxLength: 100 },
    client_email: { type: 'string', required: true, maxLength: 100 },
    client_phone: { type: 'string', required: false, maxLength: 20 },
  },
  
  review: {
    stylist_id: { type: 'string', required: true },
    rating: { type: 'number', required: true, min: 1, max: 5 },
    comment: { type: 'string', required: false, maxLength: 500 },
    service_name: { type: 'string', required: false, maxLength: 100 },
  },
  
  user: {
    first_name: { type: 'string', required: false, maxLength: 50 },
    last_name: { type: 'string', required: false, maxLength: 50 },
    email: { type: 'string', required: false, maxLength: 100 },
    bio: { type: 'string', required: false, maxLength: 500 },
    phone: { type: 'string', required: false, maxLength: 20 },
  },
};

// Utility functions for data validation and sanitization
export const validateData = (data: any, schema: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  try {
    for (const [field, rules] of Object.entries(schema)) {
      const value = data[field];
      
      if ((rules as any).required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`);
        continue;
      }
      
      if (value !== undefined && value !== null) {
        if ((rules as any).type && typeof value !== (rules as any).type) {
          errors.push(`${field} must be of type ${(rules as any).type}`);
        }
        
        if ((rules as any).minLength && value.length < (rules as any).minLength) {
          errors.push(`${field} must be at least ${(rules as any).minLength} characters long`);
        }
        
        if ((rules as any).maxLength && value.length > (rules as any).maxLength) {
          errors.push(`${field} must be no more than ${(rules as any).maxLength} characters long`);
        }
        
        if ((rules as any).min && value < (rules as any).min) {
          errors.push(`${field} must be at least ${(rules as any).min}`);
        }
        
        if ((rules as any).max && value > (rules as any).max) {
          errors.push(`${field} must be no more than ${(rules as any).max}`);
        }
      }
    }
    
    return { isValid: errors.length === 0, errors };
  } catch (error) {
    logger.error('Validation error:', error);
    return { isValid: false, errors: ['Validation failed'] };
  }
};

export const sanitizeData = (data: any): any => {
  if (typeof data === 'string') {
    // Remove HTML tags and potentially dangerous content
    return data
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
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

// Rate limiting utility
export const checkRateLimit = (userId: string): boolean => {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxRequests = 60; // 60 requests per minute
  
  const key = `rate_limit_${userId}`;
  const stored = localStorage.getItem(key);
  
  if (!stored) {
    localStorage.setItem(key, JSON.stringify({ count: 1, resetTime: now + windowMs }));
    return true;
  }
  
  const { count, resetTime } = JSON.parse(stored);
  
  if (now > resetTime) {
    localStorage.setItem(key, JSON.stringify({ count: 1, resetTime: now + windowMs }));
    return true;
  }
  
  if (count >= maxRequests) {
    return false;
  }
  
  localStorage.setItem(key, JSON.stringify({ count: count + 1, resetTime }));
  return true;
};

// Error handling utility
export const handleApiError = (error: any): string => {
  if (error.message?.includes('Rate limit exceeded')) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  
  if (error.message?.includes('Authentication required')) {
    return 'Please log in to continue.';
  }
  
  if (error.message?.includes('Insufficient permissions')) {
    return 'You do not have permission to perform this action.';
  }
  
  if (error.message?.includes('Network')) {
    return 'Network error. Please check your connection and try again.';
  }
  
  return error.message || 'An unexpected error occurred. Please try again.';
};
