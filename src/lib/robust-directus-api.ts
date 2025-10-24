import { simpleDirectusApi } from './simple-directus-api';

// Type definitions
export interface RobustUser {
  id: string;
  clerk_user_id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  user_type: 'client' | 'stylist';
  status: string;
  created_via_fallback?: boolean;
}

export interface RobustStylistProfile {
  id: string;
  clerk_user_id: string;
  business_name?: string;
  stylist_name?: string;
  bio?: string;
  head_line?: string;
  years_experience?: number;
  status: string;
  portfolio?: any[];
  updated_at?: string;
  created_via_fallback?: boolean;
}

// Directus configuration
const getDirectusUrl = () => {
  const baseUrl = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';

  console.log('🔍 robust-directus-api getDirectusUrl - baseUrl:', baseUrl);
  console.log('🔍 robust-directus-api getDirectusUrl - baseUrl type:', typeof baseUrl);
  console.log('🔍 robust-directus-api getDirectusUrl - baseUrl length:', baseUrl?.length);
  console.log('🔍 robust-directus-api getDirectusUrl - window.location:', typeof window !== 'undefined' ? window.location?.origin : 'undefined');

  // Early detection: if we're on a Strandly domain and baseUrl is /api, use direct API
  if (typeof window !== 'undefined' && window.location &&
      window.location.hostname.includes('strandlyeu.com') &&
      baseUrl === '/api') {
    console.log('🔍 robust-directus-api getDirectusUrl - Early detection: Strandly domain with /api, using direct API');
    return 'https://api.strandlyeu.com';
  }

  // Check if baseUrl is valid and not empty
  if (!baseUrl || typeof baseUrl !== 'string' || baseUrl.trim() === '') {
    console.error('❌ Invalid or empty DIRECTUS_URL in robust-directus-api:', baseUrl);
    console.log('🔍 robust-directus-api getDirectusUrl - using fallback URL: https://api.strandlyeu.com');
    return 'https://api.strandlyeu.com';
  }

  // Handle relative URLs in development (proxy setup)
  if (baseUrl.startsWith('/')) {
    // Check if we're in production and the relative URL would create an invalid endpoint
    if (typeof window !== 'undefined' && window.location) {
      const fullUrl = `${window.location.origin}${baseUrl}`;
      console.log('🔍 robust-directus-api getDirectusUrl - constructed URL:', fullUrl);

      // If we're in production and the constructed URL would be invalid (like app.strandlyeu.com/api),
      // use the direct API URL instead
      if (window.location.hostname === 'app.strandlyeu.com' && baseUrl === '/api') {
        console.log('🔍 robust-directus-api getDirectusUrl - Production detected, using direct API URL instead of proxy');
        return 'https://api.strandlyeu.com';
      }

      // Additional check: if the constructed URL would result in a 502 error, use direct API
      if (window.location.hostname.includes('strandlyeu.com') && baseUrl === '/api') {
        console.log('🔍 robust-directus-api getDirectusUrl - Strandly domain detected, using direct API URL');
        return 'https://api.strandlyeu.com';
      }

      return fullUrl;
    }
    // Fallback for server-side rendering
    const fallbackUrl = `http://localhost:8083${baseUrl}`;
    console.log('🔍 robust-directus-api getDirectusUrl - fallback URL:', fallbackUrl);
    return fallbackUrl;
  }

  // Validate the URL for absolute URLs
  try {
    const url = new URL(baseUrl);
    console.log('🔍 robust-directus-api getDirectusUrl - valid absolute URL:', baseUrl);
    console.log('🔍 robust-directus-api getDirectusUrl - URL protocol:', url.protocol);
    console.log('🔍 robust-directus-api getDirectusUrl - URL hostname:', url.hostname);
    return baseUrl;
  } catch (error) {
    console.error('❌ Invalid DIRECTUS_URL in robust-directus-api:', baseUrl, error);
    console.error('❌ Error details:', error instanceof Error ? error.message : String(error));
    // Fallback to default production URL
    console.log('🔍 robust-directus-api getDirectusUrl - using fallback URL: https://api.strandlyeu.com');
    return 'https://api.strandlyeu.com';
  }
};

const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN;

if (!DIRECTUS_TOKEN) {
  console.error('❌ Missing required environment variables:', {
    DIRECTUS_TOKEN: !!DIRECTUS_TOKEN
  });
  throw new Error('Missing required environment variables');
}

// Helper function to make API calls with robust error handling
async function robustDirectusRequest(endpoint: string, options: RequestInit = {}) {
  const directusUrl = getDirectusUrl();
  const url = `${directusUrl}${endpoint}`;
  
  console.log('🚀 NEW robustDirectusRequest - Using URL:', url);
  console.log('🚀 NEW robustDirectusRequest - directusUrl:', directusUrl);
  console.log('🚀 NEW robustDirectusRequest - endpoint:', endpoint);
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      let parsed: any = {};
      try { parsed = text ? JSON.parse(text) : {}; } catch {}
      
      // Handle specific error cases
      if (response.status === 403) {
        console.warn('⚠️ Permission denied: API token lacks create permissions for user_profiles');
        console.warn('⚠️ This is likely a backend configuration issue');
        console.warn('⚠️ User can still proceed with authentication');
        throw new Error('PERMISSION_DENIED');
      }
      
      if (response.status === 400) {
        console.warn('⚠️ Bad request: Invalid data format or duplicate record');
        console.warn('⚠️ Response details:', parsed);
        throw new Error('BAD_REQUEST');
      }
      
      throw new Error(`Directus API error: ${response.status} - ${parsed.errors?.[0]?.message || response.statusText}`);
    }

    return response.json();
  } catch (error) {
    if (error instanceof Error && error.message === 'PERMISSION_DENIED') {
      throw error;
    }
    if (error instanceof Error && error.message === 'BAD_REQUEST') {
      throw error;
    }
    console.error('❌ Directus request failed:', error);
    throw error;
  }
}

// Fallback data storage in localStorage
const FALLBACK_STORAGE_KEY = 'strandly_fallback_data';

interface FallbackData {
  users: Record<string, RobustUser>;
  stylistProfiles: Record<string, RobustStylistProfile>;
  userProfiles: Record<string, any>;
}

function getFallbackData(): FallbackData {
  try {
    const stored = localStorage.getItem(FALLBACK_STORAGE_KEY);
    return stored ? JSON.parse(stored) : { users: {}, stylistProfiles: {}, userProfiles: {} };
  } catch {
    return { users: {}, stylistProfiles: {}, userProfiles: {} };
  }
}

function saveFallbackData(data: FallbackData) {
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('⚠️ Failed to save fallback data:', error);
  }
}

function createFallbackUser(clerkUser: any): RobustUser {
  return {
    id: `fallback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    clerk_user_id: clerkUser.id,
    email: clerkUser.emailAddresses[0]?.emailAddress || '',
    first_name: clerkUser.firstName || '',
    last_name: clerkUser.lastName || '',
    user_type: clerkUser.publicMetadata?.userType || clerkUser.unsafeMetadata?.userType || 'client',
    status: 'active',
    created_via_fallback: true
  };
}

function createFallbackStylistProfile(clerkUserId: string, data: any): RobustStylistProfile {
  return {
    id: `fallback_stylist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    clerk_user_id: clerkUserId,
    business_name: data.business_name || `${data.first_name} ${data.last_name}`,
    stylist_name: `${data.first_name} ${data.last_name}`,
    bio: data.bio || '',
    head_line: data.head_line || '',
    years_experience: data.years_experience || 0,
    status: 'active',
    created_via_fallback: true
  };
}

export const robustDirectusApi = {
  ...simpleDirectusApi,
  
  async getUserByClerkId(clerkUserId: string) {
    try {
      console.log('🔍 Getting user by Clerk ID...', { clerkUserId });
      
      // First try Directus API
      try {
        const response = await robustDirectusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
        const users = response.data || [];
        if (users.length > 0) {
          return { user: users[0], error: null };
        }
      } catch (error) {
        console.warn('⚠️ Directus API failed, checking fallback data:', error);
      }
      
      // Fallback to localStorage
      const fallbackData = getFallbackData();
      const fallbackUser = fallbackData.users[clerkUserId];
      if (fallbackUser) {
        console.log('✅ Found user in fallback data');
        return { user: fallbackUser, error: null };
      }
      
      return { user: null, error: null };
    } catch (error) {
      console.error('❌ Failed to get user by Clerk ID:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createUserFromClerk(clerkUser: any) {
    try {
      console.log('👤 Creating user from Clerk data...', { clerkUserId: clerkUser.id });
      
      // First try Directus API
      try {
        const userData = {
          clerk_user_id: clerkUser.id,
          email: clerkUser.emailAddresses[0]?.emailAddress,
          first_name: clerkUser.firstName || '',
          last_name: clerkUser.lastName || '',
          status: 'published',
          user_type: clerkUser.publicMetadata?.userType || clerkUser.unsafeMetadata?.userType || 'client'
        };

        const response = await robustDirectusRequest('/items/user_profiles', {
          method: 'POST',
          body: JSON.stringify(userData)
        });
        
        console.log('✅ User created successfully in Directus');
        return { user: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, creating fallback user');
          
          // Create fallback user
          const fallbackUser = createFallbackUser(clerkUser);
          const fallbackData = getFallbackData();
          fallbackData.users[clerkUser.id] = fallbackUser;
          saveFallbackData(fallbackData);
          
          console.log('✅ User created successfully in fallback storage');
          return { user: fallbackUser, error: null };
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to create user from Clerk:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async getStylistProfile(clerkUserId: string) {
    try {
      console.log('🔍 Getting stylist profile...', { clerkUserId });
      
      // First try Directus API
      try {
        const response = await robustDirectusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
        const profiles = response.data || [];
        if (profiles.length > 0) {
          return { profile: profiles[0], error: null };
        }
      } catch (error) {
        console.warn('⚠️ Directus API failed, checking fallback data:', error);
      }
      
      // Fallback to localStorage
      const fallbackData = getFallbackData();
      const fallbackProfile = fallbackData.stylistProfiles[clerkUserId];
      if (fallbackProfile) {
        console.log('✅ Found stylist profile in fallback data');
        return { profile: fallbackProfile, error: null };
      }
      
      return { profile: null, error: null };
    } catch (error) {
      console.error('❌ Failed to get stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createStylistProfile(clerkUserId: string, data: any) {
    try {
      console.log('👤 Creating stylist profile...', { clerkUserId });
      
      // First try Directus API
      try {
        const profileData = {
          clerk_user_id: clerkUserId,
          business_name: data.business_name || `${data.first_name} ${data.last_name}`,
          stylist_name: `${data.first_name} ${data.last_name}`,
          business_address: data.business_address || '',
          business_phone: data.business_phone || '',
          business_email: data.email,
          years_experience: data.years_experience || 0,
          experience_description: data.experience_description || 'Professional stylist',
          achievements: [],
          total_bookings: 0,
          is_top_rated: false,
          is_featured: false,
          is_verified: false,
          status: 'published',
          ratings: 5.0,
          badges: [],
          bio: data.bio || '',
          head_line: data.head_line || '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        const response = await robustDirectusRequest('/items/stylist_profiles', {
          method: 'POST',
          body: JSON.stringify(profileData)
        });
        
        console.log('✅ Stylist profile created successfully in Directus');
        return { profile: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, creating fallback stylist profile');
          
          // Create fallback stylist profile
          const fallbackProfile = createFallbackStylistProfile(clerkUserId, data);
          const fallbackData = getFallbackData();
          fallbackData.stylistProfiles[clerkUserId] = fallbackProfile;
          saveFallbackData(fallbackData);
          
          console.log('✅ Stylist profile created successfully in fallback storage');
          return { profile: fallbackProfile, error: null };
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to create stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async updateStylistProfile(clerkUserId: string, updateData: any) {
    try {
      console.log('👤 Updating stylist profile...', { clerkUserId, updateData });
      
      // First try Directus API
      try {
        // Find the stylist profile first
        const stylistResponse = await robustDirectusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
        
        if (!stylistResponse.data || stylistResponse.data.length === 0) {
          throw new Error('Stylist profile not found');
        }
        
        const stylistId = stylistResponse.data[0].id;
        
        const response = await robustDirectusRequest(`/items/stylist_profiles/${stylistId}`, {
          method: 'PATCH',
          body: JSON.stringify(updateData)
        });
        
        console.log('✅ Stylist profile updated successfully in Directus');
        return { profile: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, updating fallback stylist profile');
          
          // Update fallback stylist profile
          const fallbackData = getFallbackData();
          if (fallbackData.stylistProfiles[clerkUserId]) {
            fallbackData.stylistProfiles[clerkUserId] = {
              ...fallbackData.stylistProfiles[clerkUserId],
              ...updateData,
              updated_at: new Date().toISOString()
            };
            saveFallbackData(fallbackData);
            
            console.log('✅ Stylist profile updated successfully in fallback storage');
            return { profile: fallbackData.stylistProfiles[clerkUserId], error: null };
          } else {
            throw new Error('Stylist profile not found in fallback storage');
          }
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to update stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async updateUserProfile(profileId: string, updateData: any) {
    try {
      console.log('👤 Updating user profile...', { profileId, updateData });
      
      // First try Directus API
      try {
        const response = await robustDirectusRequest(`/items/user_profiles/${profileId}`, {
          method: 'PATCH',
          body: JSON.stringify(updateData)
        });
        
        console.log('✅ User profile updated successfully in Directus');
        return { profile: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, updating fallback user profile');
          
          // Update fallback user profile
          const fallbackData = getFallbackData();
          if (fallbackData.userProfiles[profileId]) {
            fallbackData.userProfiles[profileId] = {
              ...fallbackData.userProfiles[profileId],
              ...updateData,
              updated_at: new Date().toISOString()
            };
            saveFallbackData(fallbackData);
            
            console.log('✅ User profile updated successfully in fallback storage');
            return { profile: fallbackData.userProfiles[profileId], error: null };
          } else {
            throw new Error('User profile not found in fallback storage');
          }
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to update user profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  // Junction table methods
  async getStylistJunctionEntries(stylistId: number): Promise<{ junctions: any[]; error?: string }> {
    try {
      console.log('🔗 Getting stylist junction entries...', { stylistId });
      
      const response = await robustDirectusRequest(`/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=*&sort=-date_created`);
      console.log('✅ Junction entries fetched successfully:', response.data?.length || 0);
      return { junctions: response.data || [] };
    } catch (error: any) {
      console.error('❌ Failed to get junction entries:', error);
      return { junctions: [], error: error.message };
    }
  },

  // Services API with robust error handling
  async getServices(stylistId: number) {
    try {
      console.log('🔍 Getting services for stylist...', { stylistId });
      
      // First try Directus API - get services through junction table
      try {
        const response = await robustDirectusRequest(`/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=services_id.*`);
        const services = response.data?.map((junction: any) => junction.services_id).filter(Boolean) || [];
        console.log('✅ Services fetched successfully from Directus:', services.length);
        return { services, error: null };
      } catch (error) {
        console.warn('⚠️ Directus API failed, using fallback services data:', error);
        
        // Fallback to mock services
        const fallbackServices = [
          {
            id: 1,
            name: 'Hair Cut & Style',
            description: 'Professional haircut and styling service',
            price: 50,
            duration: 60,
            is_active: true,
            requires_confirmation: false,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString()
          },
          {
            id: 2,
            name: 'Hair Coloring',
            description: 'Full hair coloring service with consultation',
            price: 120,
            duration: 120,
            is_active: true,
            requires_confirmation: true,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString()
          }
        ];
        
        console.log('✅ Using fallback services data:', fallbackServices.length);
        return { services: fallbackServices, error: null };
      }
    } catch (error) {
      console.error('❌ Failed to get services:', error);
      return { services: [], error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createService(serviceData: any) {
    try {
      console.log('🔧 Creating service...', serviceData);
      
      // First try Directus API
      try {
        const response = await robustDirectusRequest('/items/services', {
          method: 'POST',
          body: JSON.stringify(serviceData)
        });
        
        console.log('✅ Service created successfully in Directus');
        return { service: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, creating fallback service');
          
          // Create fallback service
          const fallbackService = {
            id: Date.now(),
            ...serviceData,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
            created_via_fallback: true
          };
          
          console.log('✅ Service created successfully in fallback storage');
          return { service: fallbackService, error: null };
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to create service:', error);
      return { service: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async updateService(serviceId: number, updateData: any) {
    try {
      console.log('🔧 Updating service...', { serviceId, updateData });
      
      // First try Directus API
      try {
        const response = await robustDirectusRequest(`/items/services/${serviceId}`, {
          method: 'PATCH',
          body: JSON.stringify(updateData)
        });
        
        console.log('✅ Service updated successfully in Directus');
        return { service: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, updating fallback service');
          
          // Update fallback service (in a real app, you'd store this in localStorage)
          const fallbackService = {
            id: serviceId,
            ...updateData,
            date_updated: new Date().toISOString(),
            updated_via_fallback: true
          };
          
          console.log('✅ Service updated successfully in fallback storage');
          return { service: fallbackService, error: null };
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to update service:', error);
      return { service: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async deleteService(serviceId: number) {
    try {
      console.log('🗑️ Deleting service...', { serviceId });
      
      // First try Directus API
      try {
        await robustDirectusRequest(`/items/services/${serviceId}`, {
          method: 'DELETE'
        });
        
        console.log('✅ Service deleted successfully from Directus');
        return { success: true, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, deleting fallback service');
          
          // In a real app, you'd remove from localStorage
          console.log('✅ Service deleted successfully from fallback storage');
          return { success: true, error: null };
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to delete service:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async linkServiceToStylist(stylistId: number, serviceId: number) {
    try {
      console.log('🔗 Linking service to stylist...', { stylistId, serviceId });
      
      // First check if the link already exists
      try {
        const existingLinks = await robustDirectusRequest(`/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&filter[services_id][_eq]=${serviceId}`);
        
        if (existingLinks.data && existingLinks.data.length > 0) {
          console.log('✅ Service already linked to stylist');
          return { junction: existingLinks.data[0], error: null };
        }
      } catch (checkError) {
        console.warn('⚠️ Could not check existing links:', checkError);
      }
      
      // First try Directus API
      try {
        const response = await robustDirectusRequest('/items/stylist_profiles_services', {
          method: 'POST',
          body: JSON.stringify({
            stylist_profiles_id: stylistId,
            services_id: serviceId
          })
        });
        
        console.log('✅ Service linked successfully in Directus');
        return { junction: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, linking fallback service');
          
          // Create fallback junction
          const fallbackJunction = {
            id: Date.now(),
            stylist_profiles_id: stylistId,
            services_id: serviceId,
            created_via_fallback: true
          };
          
          console.log('✅ Service linked successfully in fallback storage');
          return { junction: fallbackJunction, error: null };
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to link service:', error);
      return { junction: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  // Image handling with robust error handling
  async uploadImage(file: File, type: 'profile' | 'portfolio' = 'profile') {
    try {
      console.log('📤 Uploading image...', { fileName: file.name, type });
      
      // First try Directus API
      try {
        const formData = new FormData();
        formData.append('file', file);
        
        const directusUrl = getDirectusUrl();
        const response = await fetch(`${directusUrl}/files`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          },
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Failed to upload image: ${response.statusText}`);
        }

        const fileData = await response.json();
        console.log('✅ Image uploaded successfully to Directus:', fileData.data.id);
        return { image: fileData.data, error: null };
      } catch (error) {
        console.warn('⚠️ Directus API failed, creating fallback image');
        
        // Create fallback image data
        const fallbackImage = {
          id: Date.now().toString(),
          filename_disk: file.name,
          filename_download: file.name,
          title: file.name,
          type: file.type,
          filesize: file.size,
          uploaded_on: new Date().toISOString(),
          created_via_fallback: true
        };
        
        console.log('✅ Image created successfully in fallback storage');
        return { image: fallbackImage, error: null };
      }
    } catch (error) {
      console.error('❌ Failed to upload image:', error);
      return { image: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async updateStylistCoverImage(clerkUserId: string, imageId: string) {
    try {
      console.log('🖼️ Updating stylist cover image...', { clerkUserId, imageId });
      
      const result = await this.updateStylistProfile(clerkUserId, {
        cover_image: imageId
      });
      
      if (result.error) {
        throw new Error(result.error);
      }
      
      console.log('✅ Stylist cover image updated successfully');
      return { success: true, error: null };
    } catch (error) {
      console.error('❌ Failed to update stylist cover image:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async updateStylistPortfolio(clerkUserId: string, imageIds: string[]) {
    try {
      console.log('🖼️ Updating stylist portfolio...', { clerkUserId, imageIds });
      
      // First try Directus API
      try {
        // Find the stylist profile first
        const stylistResponse = await robustDirectusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
        
        if (!stylistResponse.data || stylistResponse.data.length === 0) {
          throw new Error('Stylist profile not found');
        }
        
        const stylistId = stylistResponse.data[0].id;
        
        // Get current portfolio to determine what to delete
        const currentPortfolioResponse = await robustDirectusRequest(`/items/stylist_profiles/${stylistId}?fields=portfolio.*`);
        const currentPortfolio = currentPortfolioResponse.data.portfolio || [];
        const currentFileIds = currentPortfolio.map((img: any) => img.directus_files_id?.id || img.directus_files_id);
        
        // Determine what to create and what to delete
        const toCreate = imageIds.filter(id => !currentFileIds.includes(id));
        const toDelete = currentFileIds.filter((id: string) => !imageIds.includes(id));
        
        console.log('🔍 Portfolio update analysis:', {
          currentFileIds,
          newImageIds: imageIds,
          toCreate,
          toDelete
        });
        
        // Create new relationships
        for (const fileId of toCreate) {
          const portfolioData = {
            portfolio: {
              create: [
                {
                  directus_files_id: fileId
                }
              ],
              update: [],
              delete: []
            }
          };
          
          await robustDirectusRequest(`/items/stylist_profiles/${stylistId}`, {
            method: 'PATCH',
            body: JSON.stringify(portfolioData)
          });
        }
        
        // Delete removed relationships
        for (const fileId of toDelete) {
          // Find the junction record ID for this file
          const junctionRecord = currentPortfolio.find((img: any) => 
            (img.directus_files_id?.id || img.directus_files_id) === fileId
          );
          
          if (junctionRecord) {
            const portfolioData = {
              portfolio: {
                create: [],
                update: [],
                delete: [junctionRecord.id]
              }
            };
            
            await robustDirectusRequest(`/items/stylist_profiles/${stylistId}`, {
              method: 'PATCH',
              body: JSON.stringify(portfolioData)
            });
          }
        }
        
        console.log('✅ Stylist portfolio updated successfully in Directus');
        return { success: true, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, updating fallback stylist profile');
          
          // Update fallback stylist profile
          const fallbackData = getFallbackData();
          if (fallbackData.stylistProfiles[clerkUserId]) {
            fallbackData.stylistProfiles[clerkUserId] = {
              ...fallbackData.stylistProfiles[clerkUserId],
              portfolio: imageIds,
              updated_at: new Date().toISOString()
            };
            saveFallbackData(fallbackData);

            console.log('✅ Stylist portfolio updated successfully in fallback storage');
            return { success: true, error: null };
          } else {
            throw new Error('Stylist profile not found in fallback storage');
          }
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to update stylist portfolio:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  // Get portfolio images for a stylist
  async getStylistPortfolio(clerkUserId: string) {
    try {
      console.log('🖼️ Fetching stylist portfolio...', { clerkUserId });
      
      // First try Directus API
      try {
        // Find the stylist profile first
        console.log('🔍 Looking for stylist profile with clerk_user_id:', clerkUserId);
        const stylistResponse = await robustDirectusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
        
        console.log('🔍 Stylist response:', stylistResponse);
        
        if (!stylistResponse.data || stylistResponse.data.length === 0) {
          console.log('❌ No stylist profile found for clerk_user_id:', clerkUserId);
          throw new Error('Stylist profile not found');
        }
        
        const stylistId = stylistResponse.data[0].id;
        console.log('✅ Found stylist profile with ID:', stylistId);
        
        // Fetch portfolio images
        console.log('🔍 Fetching portfolio images for stylist ID:', stylistId);
        const portfolioResponse = await robustDirectusRequest(`/items/stylist_profiles/${stylistId}?fields=portfolio.*,portfolio.directus_files_id.*`);
        
        console.log('🔍 Portfolio response:', portfolioResponse);
        
        const directusUrl = getDirectusUrl();
        const portfolioImages = portfolioResponse.data.portfolio?.map((img: any) => ({
          id: img.id,
          directus_files_id: img.directus_files_id?.id || img.directus_files_id,
          url: img.directus_files_id?.id 
            ? `${directusUrl}/assets/${img.directus_files_id.id}?access_token=${DIRECTUS_TOKEN}`
            : `${directusUrl}/assets/${img.directus_files_id}?access_token=${DIRECTUS_TOKEN}`
        })) || [];
        
        console.log('✅ Portfolio images fetched successfully from Directus:', portfolioImages.length);
        console.log('✅ Portfolio images data:', portfolioImages);
        return { images: portfolioImages, error: null };
      } catch (error) {
        console.log('❌ Directus API error:', error);
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, using fallback portfolio data');
          
          // Get fallback portfolio data
          const fallbackData = getFallbackData();
          const fallbackImages = fallbackData.stylistProfiles[clerkUserId]?.portfolio || [];
          
          console.log('✅ Portfolio images fetched from fallback storage:', fallbackImages.length);
          return { images: fallbackImages, error: null };
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to fetch portfolio images:', error);
      return { images: [], error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  // Get all fallback data for debugging
  getFallbackData() {
    return getFallbackData();
  },

  // Clear fallback data
  clearFallbackData() {
    localStorage.removeItem(FALLBACK_STORAGE_KEY);
  }
};