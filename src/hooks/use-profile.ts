import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import directus, { readItems, createItem, updateItem, deleteItem } from "@/lib/directus-client";
// import { getDirectusAssetUrl } from "@/lib/directus-blog"; // Unused import
import { useUnifiedAuth } from "@/contexts/UnifiedAuthContext";
import { useToastSimple } from "./use-toast-simple";

// Types for profile data
export interface ProfileData {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  bio?: string;
  profile_picture?: string;
  location?: string;
  gender?: string;
  user_id: number;
  status: string;
  date_created: string;
  date_updated: string;
}

export interface StylistData {
  id: number;
  user_id: number;
  business_name?: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  social_instagram?: string;
  social_facebook?: string;
  years_experience?: number;
  specialties?: string[];
  achievements?: string[];
  bio?: string;
  profile_picture?: string;
  status: string;
  date_created: string;
  date_updated: string;
}

export interface ServiceData {
  id: number;
  stylist_id: number;
  name: string;
  description: string;
  price: number;
  duration: number;
  category: string;
  is_active: boolean;
  date_created: string;
  date_updated: string;
}

export interface BusinessHoursData {
  id: number;
  stylist_id: number;
  day_of_week: string;
  is_open: boolean;
  open_time?: string;
  close_time?: string;
  date_created: string;
  date_updated: string;
}

export interface PortfolioData {
  id: number;
  stylist_id: number;
  image_url: string;
  caption?: string;
  is_featured: boolean;
  date_created: string;
  date_updated: string;
}

// Client Profile Hooks
export const useClientProfile = () => {
  const { user } = useUnifiedAuth();
  
  return useQuery({
    queryKey: ['client-profile', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return null;
      
      try {
        const profiles = await directus.request(readItems('profiles', {
          filter: { user_id: { _eq: parseInt(user.directusId) } },
          fields: ['*']
        }));
        
        return profiles[0] || null;
      } catch (error) {
        console.error('Error fetching client profile:', error);
        return null;
      }
    },
    enabled: !!user?.directusId && user?.userType === 'client',
    staleTime: 5 * 60 * 1000,
  });
};

export const useUpdateClientProfile = () => {
  const queryClient = useQueryClient();
  const { user } = useUnifiedAuth();
  const { showSuccess, showError } = useToastSimple();
  
  return useMutation({
    mutationFn: async (profileData: Partial<ProfileData>) => {
      if (!user?.directusId) throw new Error('User not authenticated');
      
      const profiles = await directus.request(readItems('profiles', {
        filter: { user_id: { _eq: parseInt(user.directusId) } },
        fields: ['id']
      }));
      
      if (profiles.length === 0) {
        // Create new profile
        return await directus.request(createItem('profiles', {
          ...profileData,
          user_id: parseInt(user.directusId),
          status: 'published'
        }));
      } else {
        // Update existing profile
        return await directus.request(updateItem('profiles', profiles[0].id, profileData));
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-profile', user?.directusId] });
      showSuccess("Profile Updated", "Your profile has been updated successfully.");
    },
    onError: (error: any) => {
      showError("Update Failed", error.message || "Failed to update profile. Please try again.");
    }
  });
};

// Stylist Profile Hooks
export const useStylistProfile = () => {
  const { user } = useUnifiedAuth();
  
  return useQuery({
    queryKey: ['stylist-profile', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return null;
      
      try {
        const stylists = await directus.request(readItems('stylists', {
          filter: { user_id: { _eq: parseInt(user.directusId) } },
          fields: ['*']
        }));
        
        return stylists[0] || null;
      } catch (error) {
        console.error('Error fetching stylist profile:', error);
        return null;
      }
    },
    enabled: !!user?.directusId && user?.userType === 'stylist',
    staleTime: 5 * 60 * 1000,
  });
};

export const useUpdateStylistProfile = () => {
  const queryClient = useQueryClient();
  const { user } = useUnifiedAuth();
  const { showSuccess, showError } = useToastSimple();
  
  return useMutation({
    mutationFn: async (stylistData: Partial<StylistData>) => {
      if (!user?.directusId) throw new Error('User not authenticated');
      
      const stylists = await directus.request(readItems('stylists', {
        filter: { user_id: { _eq: parseInt(user.directusId) } },
        fields: ['id']
      }));
      
      if (stylists.length === 0) {
        // WEBHOOK MODE: Skip direct stylist profile creation
        console.log('🔄 WEBHOOK MODE: Skipping direct stylist profile creation');
        console.log('📋 Profile will be created by webhook with proper defaults');
        throw new Error('Stylist profile not found. Please ensure you have completed the signup process.');
      } else {
        // Update existing stylist profile
        return await directus.request(updateItem('stylists', stylists[0].id, stylistData));
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylist-profile', user?.directusId] });
      showSuccess("Profile Updated", "Your stylist profile has been updated successfully.");
    },
    onError: (error: any) => {
      showError("Update Failed", error.message || "Failed to update stylist profile. Please try again.");
    }
  });
};

// Services Hooks
export const useStylistServices = () => {
  const { user } = useUnifiedAuth();
  
  return useQuery({
    queryKey: ['stylist-services', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return [];
      
      const services = await directus.request(readItems('services', {
        filter: { stylist_id: { _eq: parseInt(user.directusId) } },
        fields: ['*'],
        sort: ['date_created']
      }));
      
      return services || [];
    },
    enabled: !!user?.directusId && user?.userType === 'stylist',
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateService = () => {
  const queryClient = useQueryClient();
  const { user } = useUnifiedAuth();
  const { showSuccess, showError } = useToastSimple();
  
  return useMutation({
    mutationFn: async (serviceData: Omit<ServiceData, 'id' | 'stylist_id' | 'date_created' | 'date_updated'>) => {
      if (!user?.directusId) throw new Error('User not authenticated');
      
      return await directus.request(createItem('services', {
        ...serviceData,
        stylist_id: parseInt(user.directusId),
        status: 'published'
      }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylist-services', user?.directusId] });
      showSuccess("Service Added", "Your service has been added successfully.");
    },
    onError: (error: any) => {
      showError("Add Failed", error.message || "Failed to add service. Please try again.");
    }
  });
};

export const useUpdateService = () => {
  const queryClient = useQueryClient();
  const { user } = useUnifiedAuth();
  const { showSuccess, showError } = useToastSimple();
  
  return useMutation({
    mutationFn: async ({ id, ...serviceData }: Partial<ServiceData> & { id: number }) => {
      return await directus.request(updateItem('services', id, serviceData));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylist-services', user?.directusId] });
      showSuccess("Service Updated", "Your service has been updated successfully.");
    },
    onError: (error: any) => {
      showError("Update Failed", error.message || "Failed to update service. Please try again.");
    }
  });
};

export const useDeleteService = () => {
  const queryClient = useQueryClient();
  const { user } = useUnifiedAuth();
  const { showSuccess, showError } = useToastSimple();
  
  return useMutation({
    mutationFn: async (serviceId: number) => {
      return await directus.request(deleteItem('services', serviceId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylist-services', user?.directusId] });
      showSuccess("Service Deleted", "Your service has been deleted successfully.");
    },
    onError: (error: any) => {
      showError("Delete Failed", error.message || "Failed to delete service. Please try again.");
    }
  });
};

// Business Hours Hooks
export const useBusinessHours = () => {
  const { user } = useUnifiedAuth();
  
  return useQuery({
    queryKey: ['business-hours', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return [];
      
      const hours = await directus.request(readItems('business_hours', {
        filter: { stylist_id: { _eq: parseInt(user.directusId) } },
        fields: ['*'],
        sort: ['day_of_week']
      }));
      
      return hours || [];
    },
    enabled: !!user?.directusId && user?.userType === 'stylist',
    staleTime: 5 * 60 * 1000,
  });
};

export const useUpdateBusinessHours = () => {
  const queryClient = useQueryClient();
  const { user } = useUnifiedAuth();
  const { showSuccess, showError } = useToastSimple();
  
  return useMutation({
    mutationFn: async (hoursData: BusinessHoursData[]) => {
      if (!user?.directusId) throw new Error('User not authenticated');
      
      // Get existing hours
      const existingHours = await directus.request(readItems('business_hours', {
        filter: { stylist_id: { _eq: parseInt(user.directusId) } },
        fields: ['id', 'day_of_week']
      }));
      
      const results = [];
      
      for (const hourData of hoursData) {
        const existing = existingHours.find(h => h.day_of_week === hourData.day_of_week);
        
        if (existing) {
          // Update existing
          const result = await directus.request(updateItem('business_hours', existing.id, hourData));
          results.push(result);
        } else {
          // Create new
          const result = await directus.request(createItem('business_hours', {
            ...hourData,
            stylist_id: parseInt(user.directusId),
            status: 'published'
          }));
          results.push(result);
        }
      }
      
      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-hours', user?.directusId] });
      showSuccess("Business Hours Updated", "Your business hours have been updated successfully.");
    },
    onError: (error: any) => {
      showError("Update Failed", error.message || "Failed to update business hours. Please try again.");
    }
  });
};

// Portfolio Hooks
export const usePortfolio = () => {
  const { user } = useUnifiedAuth();
  
  return useQuery({
    queryKey: ['portfolio', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return [];
      
      const portfolio = await directus.request(readItems('portfolio', {
        filter: { stylist_id: { _eq: parseInt(user.directusId) } },
        fields: ['*'],
        sort: ['-date_created']
      }));
      
      return portfolio || [];
    },
    enabled: !!user?.directusId && user?.userType === 'stylist',
    staleTime: 5 * 60 * 1000,
  });
};

export const useUploadPortfolioImage = () => {
  const queryClient = useQueryClient();
  const { user } = useUnifiedAuth();
  const { showSuccess, showError } = useToastSimple();
  
  return useMutation({
    mutationFn: async ({ imageUrl, caption }: { imageUrl: string; caption?: string }) => {
      if (!user?.directusId) throw new Error('User not authenticated');
      
      return await directus.request(createItem('portfolio', {
        stylist_id: parseInt(user.directusId),
        image_url: imageUrl,
        caption,
        is_featured: false,
        status: 'published'
      }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio', user?.directusId] });
      showSuccess("Image Uploaded", "Your portfolio image has been uploaded successfully.");
    },
    onError: (error: any) => {
      showError("Upload Failed", error.message || "Failed to upload image. Please try again.");
    }
  });
};

export const useDeletePortfolioImage = () => {
  const queryClient = useQueryClient();
  const { user } = useUnifiedAuth();
  const { showSuccess, showError } = useToastSimple();
  
  return useMutation({
    mutationFn: async (imageId: number) => {
      return await directus.request(deleteItem('portfolio', imageId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio', user?.directusId] });
      showSuccess("Image Deleted", "Your portfolio image has been deleted successfully.");
    },
    onError: (error: any) => {
      showError("Delete Failed", error.message || "Failed to delete image. Please try again.");
    }
  });
};

// Appointments Hooks
export const useClientAppointments = () => {
  const { user } = useUnifiedAuth();
  
  return useQuery({
    queryKey: ['client-appointments', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return [];
      
      const appointments = await directus.request(readItems('appointments', {
        filter: { customer_id: { _eq: parseInt(user.directusId) } },
        fields: ['*', 'stylist_id.*', 'stylist_id.profile.*'],
        sort: ['-appointment_date']
      }));
      
      return appointments || [];
    },
    enabled: !!user?.directusId && user?.userType === 'client',
    staleTime: 2 * 60 * 1000,
  });
};

export const useStylistAppointments = () => {
  const { user } = useUnifiedAuth();
  
  return useQuery({
    queryKey: ['stylist-appointments', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return [];
      
      const appointments = await directus.request(readItems('appointments', {
        filter: { stylist_id: { _eq: parseInt(user.directusId) } },
        fields: ['*', 'customer_id.*', 'customer_id.profile.*'],
        sort: ['-appointment_date']
      }));
      
      return appointments || [];
    },
    enabled: !!user?.directusId && user?.userType === 'stylist',
    staleTime: 2 * 60 * 1000,
  });
};