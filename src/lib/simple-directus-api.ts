export interface SimpleStylist {
  id: number;
  user_id: number;
  clerk_user_id: string;
  first_name?: string;
  last_name?: string;
  business_name?: string;
  headline?: string;
  bio?: string;
  ratings: number;
  total_reviews: number;
  total_bookings?: number;
  total_revenue?: number;
  years_experience?: number;
  specialities?: string[];
  badges?: string[];
  availability?: any;
  cover_image?: string;
  portfolio?: any[];
  social_instagram?: string;
  social_website?: string;
  social_links?: any;
  location_latitude?: number;
  location_longitude?: number;
  is_featured?: boolean;
  is_verified?: boolean;
  is_online?: boolean;
  status: 'draft' | 'published' | 'archived';
  metadata?: any;
  date_created?: string;
  date_updated?: string;
  // Account type fields
  account_type: 'individual' | 'business';
  business_license?: string;
  business_website?: string;
  business_description?: string;
  number_of_stylists?: number;
  business_hours?: any;
  business_amenities?: string[];
  stylist_license?: string;
  stylist_specialties?: string[];
  stylist_certifications?: string[];
}

export interface SimpleProfile {
  id: string; // Changed to string for UUID
  user_id: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  avatar?: string;
  bio?: string;
  date_created: string;
  date_updated?: string;
}

export interface StylistWithProfile {
  stylist: SimpleStylist;
  profile: SimpleProfile;
}

export interface SimpleService {
  id: number;
  name: string;
  description: string;
  price: string; // Changed from number to string (decimal)
  currency: string;
  price_is_from: boolean;
  duration_minutes: number | null;
  is_active: boolean;
  buffer_time_after?: number | null;
  requires_confirmation: boolean;
  display_order?: number | null;
  cover?: string | null;
  date_created?: string;
  date_updated?: string;
}

export interface SimplePortfolioImage {
  id: number; // This is the ID of the junction record
  directus_files_id: string;
  url: string;
}

export interface SimpleBusinessHours {
  [key: string]: {
    start: string;
    end: string;
    enabled: boolean;
  };
}

// Type for real data only
export type StylistWithProfileData = StylistWithProfile;

// Directus configuration
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN;

console.log('🔧 Simple Directus Config:', {
  url: DIRECTUS_URL,
  token: DIRECTUS_TOKEN ? `${DIRECTUS_TOKEN.substring(0, 10)}...` : 'MISSING'
});

// Helper function to make API calls
async function directusRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;
  // Debug outgoing request (mask token)
  // eslint-disable-next-line no-console
  console.debug('[simpleDirectusApi] request', {
    url,
    method: options.method || 'GET',
    headers: {
      ...(options.headers || {}),
      Authorization: DIRECTUS_TOKEN ? `Bearer ${DIRECTUS_TOKEN.substring(0, 6)}…` : 'MISSING'
    },
    body: options.body && typeof options.body === 'string' ? JSON.parse(options.body) : undefined

  });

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
    // eslint-disable-next-line no-console
    console.error('[simpleDirectusApi] response error', {
      url,
      status: response.status,
      statusText: response.statusText,
      body: text?.slice(0, 500)
    });
    throw new Error(`Directus API error: ${response.status} - ${parsed.errors?.[0]?.message || response.statusText}`);
  }

  return response.json();
}

export const simpleDirectusApi = {
  async readItems(collection: string, query: { filter: object }): Promise<any[]> {
    try {
      const params = `filter=${encodeURIComponent(JSON.stringify(query.filter))}`;
      const response = await directusRequest(`/items/${collection}?${params}`);
      return response.data || [];
    } catch (error) {
      console.error(`❌ Failed to read items from ${collection}:`, error);
      // Re-throw the error to be handled by the calling function
      throw error;
    }
  },

  async createUserProfile(userData: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    phone_number: string;
    user_type: 'stylist' | 'client';
    status: string;
    bio?: string;
  }): Promise<any> {
    try {
      console.log('🔄 Creating user profile:', userData);
      const response = await directusRequest('/items/user_profiles', {
        method: 'POST',
        body: JSON.stringify(userData)
      });
      console.log('✅ User profile created:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Failed to create user profile:', error);
      throw error;
    }
  },

  async createStylistProfile(stylistData: {
    clerk_user_id: string;
    business_name: string;
    stylist_name: string;
    business_address: string;
    business_phone: string;
    ratings: number;
    badges: string[];
    bio: string;
    head_line: string;
    is_featured: boolean;
    is_verified: boolean;
    is_top_rated: boolean;
    status: string;
  }): Promise<any> {
    try {
      console.log('🔄 Creating stylist profile:', stylistData);
      const response = await directusRequest('/items/stylist_profiles', {
        method: 'POST',
        body: JSON.stringify(stylistData)
      });
      console.log('✅ Stylist profile created:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Failed to create stylist profile:', error);
      throw error;
    }
  },

  async createClientProfile(clientData: {
    clerk_user_id: string;
    preferences: any;
  }): Promise<any> {
    try {
      console.log('🔄 Creating client profile:', clientData);
      const response = await directusRequest('/items/client_profiles', {
        method: 'POST',
        body: JSON.stringify(clientData)
      });
      console.log('✅ Client profile created:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Failed to create client profile:', error);
      throw error;
    }
  },

  async uploadCoverImage(stylistId: number, imageFile: File): Promise<any> {
    try {
      console.log('📤 Uploading cover image for stylist:', stylistId);
      const formData = new FormData();
      formData.append('file', imageFile);
      
      const response = await fetch(`${DIRECTUS_URL}/files`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Failed to upload cover image: ${response.statusText}`);
      }

      const fileData = await response.json();
      console.log('✅ Cover image uploaded:', fileData.data.id);

      // Update stylist profile with cover image
      await directusRequest(`/items/stylist_profiles/${stylistId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          cover_image: fileData.data.id
        })
      });

      return fileData.data;
    } catch (error) {
      console.error('❌ Failed to upload cover image:', error);
      throw error;
    }
  },

  async uploadMultiplePortfolioImages(stylistId: number, imageFiles: File[]): Promise<any[]> {
    try {
      console.log('📤 Uploading portfolio images for stylist:', stylistId);
      const uploadedFiles = [];

      for (const imageFile of imageFiles) {
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const response = await fetch(`${DIRECTUS_URL}/files`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          },
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Failed to upload portfolio image: ${response.statusText}`);
        }

        const fileData = await response.json();
        uploadedFiles.push(fileData.data.id);
        console.log('✅ Portfolio image uploaded:', fileData.data.id);
      }

      // Update stylist profile with portfolio images
      await directusRequest(`/items/stylist_profiles/${stylistId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          portfolio: uploadedFiles
        })
      });

      return uploadedFiles;
    } catch (error) {
      console.error('❌ Failed to upload portfolio images:', error);
      throw error;
    }
  },
  async getStylists(): Promise<StylistWithProfileData[]> {
    try {
      console.log('🔍 Fetching stylists...');
      const response = await directusRequest('/items/stylist_profiles?fields=*,user_id.*');
      const stylists = response.data || [];
      if (stylists.length === 0) return [];

      const result = stylists.map((stylist: any) => ({
        stylist: stylist,
        profile: stylist.user_id
      })).filter((s: any) => s.profile);

      console.log('✅ Fetched stylists with profiles:', result.length);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch stylists:', error);
      return [];
    }
  },

  async getStylistById(stylistId: string): Promise<StylistWithProfileData | null> {
    try {
      console.log('🔍 Fetching stylist by ID...', { stylistId });

      const response = await directusRequest(`/items/stylist_profiles/${stylistId}?fields=*,user_id.*,cover_image.*,portfolio.*`);
 
      const stylistProfile = response.data;
console.log('🔍 Stylist profile:', stylistProfile);
console.log('🔍 Stylist profile:', response);
      if (!stylistProfile) {
        console.log('📭 No stylist found with that ID');
        console.log('🔍 Stylist profile:', stylistProfile);
        console.log('🔍 Stylist profile:', response);
        return null;
      }

      const user = stylistProfile.user_id;

      if (!user) {
        console.error('❌ Stylist profile is missing a linked user:', stylistProfile.id);
        console.log('🔍 Stylist profile:', stylistProfile);
        console.log('🔍 Stylist profile:', response);
        return null;
      }

      const result: StylistWithProfileData = {
        stylist: stylistProfile as SimpleStylist,
        profile: user as SimpleProfile,
      };

      console.log('✅ Fetched single stylist with profile:', result);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch stylist by ID:', error);
      return null;
    }
  },

  /**
   * Get featured stylists
   */
  async getFeaturedStylists(limit: number = 6): Promise<StylistWithProfileData[]> {
    try {
      console.log('⭐ Fetching featured stylists...');

      // First try to get stylists with high ratings or is_featured
      let response = await directusRequest(`/items/stylist_profiles?filter[ratings][_gte]=4&limit=${limit}`);
      let stylists = response.data || [];

      // If no high-rated stylists, get any stylists as fallback
      if (stylists.length === 0) {
        console.log('📭 No high-rated stylists found, fetching any stylists...');
        response = await directusRequest(`/items/stylist_profiles?limit=${limit}&sort=-date_created`);
        stylists = response.data || [];
      }

      if (stylists.length === 0) {
        console.log('📭 No stylists found in database');
        return [];
      }

      const featuredStylists: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          const userResponse = await directusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${stylist.clerk_user_id}`);
          const users = userResponse.data || [];

          if (users && users.length > 0) {
            const user = users[0];
            featuredStylists.push({
              stylist: stylist as SimpleStylist,
              profile: {
                id: user.id,
                user_id: user.id,
                first_name: user.first_name || '',
                last_name: user.last_name || '',
                phone_number: user.phone_number || '',
                profile_picture: user.avatar || '',
                bio: user.bio || '',
                date_created: user.created_at || new Date().toISOString(),
                date_updated: user.updated_at || new Date().toISOString()
              } as SimpleProfile
            });
          }
        } catch (error) {
          console.warn(`Failed to get user for featured stylist ${stylist.clerk_user_id}:`, error);
        }
      }

      console.log('✅ Featured stylists with profiles:', featuredStylists.length);
      return featuredStylists;
    } catch (error) {
      console.error('❌ Failed to fetch featured stylists:', error);
      return [];
    }
  },

  /**
   * Search stylists with filters
   */
  async searchStylists(filters: {
    query?: string;
    location?: string;
    services?: string[];
    priceRange?: [number, number];
    sortBy?: string;
    limit?: number;
  } = {}): Promise<StylistWithProfileData[]> {
    try {
      console.log('🔍 Searching stylists with filters:', filters);

      let filterQuery = '';
      
      if (filters.query) {
        const query = encodeURIComponent(filters.query);
        filterQuery += `&filter[_or][0][business_name][_icontains]=${query}`;
        filterQuery += `&filter[_or][1][stylist_name][_icontains]=${query}`;
        filterQuery += `&filter[_or][2][bio][_icontains]=${query}`;
      }

      if (filters.location) {
        const location = encodeURIComponent(filters.location);
        filterQuery += `&filter[business_address][_icontains]=${location}`;
      }

      if (filters.priceRange) {
        filterQuery += `&filter[ratings][_gte]=${filters.priceRange[0]}`;
        filterQuery += `&filter[ratings][_lte]=${filters.priceRange[1]}`;
      }

      const limit = filters.limit || 20;
      const fullQuery = `/items/stylist_profiles?${filterQuery}&limit=${limit}`;
      console.log('🔍 Full query being sent to Directus:', fullQuery);
      const response = await directusRequest(fullQuery);
      const stylists = response.data || [];

      if (stylists.length === 0) {
        console.log('📭 No search results found in database');
        return [];
      }

      const searchResults: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          const userResponse = await directusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${stylist.clerk_user_id}`);
          const users = userResponse.data || [];

          if (users && users.length > 0) {
            const user = users[0];
            searchResults.push({
              stylist: stylist as SimpleStylist,
              profile: {
                id: user.id,
                user_id: user.id,
                first_name: user.first_name || '',
                last_name: user.last_name || '',
                phone_number: user.phone_number || '',
                profile_picture: user.avatar || '',
                bio: user.bio || '',
                date_created: user.created_at || new Date().toISOString(),
                date_updated: user.updated_at || new Date().toISOString()
              } as SimpleProfile
            });
          }
        } catch (error) {
          console.warn(`Failed to get user for search result ${stylist.clerk_user_id}:`, error);
        }
      }

      console.log('✅ Search results with profiles:', searchResults.length);
      return searchResults;
    } catch (error) {
      console.error('❌ Failed to search stylists:', error);
      return [];
    }
  },

  /**
   * Create a user profile
   */
  async createUserProfile(userData: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    phone_number?: string;
    user_type: 'client' | 'stylist';
    status: string;
    bio?: string;
  }): Promise<any> {
    try {
      console.log('🔧 Creating user profile with data:', userData);
      
      const userRecord = {
        // id: userData.id,
        clerk_user_id: userData.id,
        email: userData.email,
        first_name: userData.first_name,
        last_name: userData.last_name,
        phone_number: userData.phone_number,
        user_type: userData.user_type,
        status: userData.status,
        bio: userData.bio || '',
        // created_at: new Date().toISOString(),
        // updated_at: new Date().toISOString()
      };

      console.log('📦 Sending user record to Directus:', userRecord);

      // Make actual API call to Directus
      const response = await directusRequest('/items/user_profiles', {
        method: 'POST',
        body: JSON.stringify(userRecord)
      });

      console.log('✅ User profile created in Directus, response:', response);
      return response.data;
      
    } catch (error) {
      console.log(userData);
      console.error('❌ Failed to create user profile:', error);
      return null;
    }
  },

  /**
   * Update a user profile
   */
  async updateUserProfile(profileId: string, userData: Partial<SimpleProfile>): Promise<any> {
    try {
      console.log('🔧 Updating user profile...', { profileId });
      
      const response = await directusRequest(`/items/user_profiles/${profileId}`, {
        method: 'PATCH',
        body: JSON.stringify(userData)
      });

      console.log('✅ User profile updated in Directus:', response);
      return response.data;
      
    } catch (error) {
      console.error('❌ Failed to update user profile:', error);
      return null;
    }
  },

  /**
   * Create a stylist profile
   */
  async createStylistProfile(profileData: {
    clerk_user_id: string;
    business_name: string;
    stylist_name: string;
    business_address: string;
    business_phone: string;
    ratings: number;
    badges: string[];
    bio: string;
    head_line: string;
    is_featured: boolean;
    is_verified: boolean;
    is_top_rated: boolean;
    status: string;
  }): Promise<any> {
    try {
      console.log('🔧 Creating stylist profile...', { clerk_user_id: profileData.clerk_user_id, business_name: profileData.business_name });
      
      // Default business hours (8-5 weekdays, closed weekends)
      const defaultBusinessHours = {
        monday: { open: '08:00', close: '17:00', closed: false },
        tuesday: { open: '08:00', close: '17:00', closed: false },
        wednesday: { open: '08:00', close: '17:00', closed: false },
        thursday: { open: '08:00', close: '17:00', closed: false },
        friday: { open: '08:00', close: '17:00', closed: false },
        saturday: { open: '08:00', close: '17:00', closed: true },
        sunday: { open: '08:00', close: '17:00', closed: true }
      };

      const profileRecord = {
        clerk_user_id: profileData.clerk_user_id,
        business_name: profileData.business_name,
        stylist_name: profileData.stylist_name,
        business_address: profileData.business_address,
        business_phone: profileData.business_phone,
        ratings: 0,
        total_bookings: 0,
        total_revenue: 0,
        badges: profileData.badges,
        bio: profileData.bio,
        head_line: profileData.head_line,
        is_featured: profileData.is_featured,
        is_verified: profileData.is_verified,
        is_top_rated: profileData.is_top_rated,
        status: profileData.status,
        availability: defaultBusinessHours,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Make actual API call to Directus
      const response = await directusRequest('/items/stylist_profiles', {
        method: 'POST',
        body: JSON.stringify(profileRecord)
      });

      console.log('✅ Stylist profile created in Directus:', response);
      return response.data;
      
    } catch (error) {
      console.error('❌ Failed to create stylist profile:', error);
      return null;
    }
  },

  /**
   * Create a client profile
   */
  async createClientProfile(profileData: {
    clerk_user_id: string;
    preferences: {
      hair_type?: string;
      hair_concerns?: string;
      favorite_styles?: string;
    };
  }): Promise<any> {
    try {
      console.log('🔧 Creating client profile...', { clerk_user_id: profileData.clerk_user_id });
      
      const profileRecord = {
        clerk_user_id: profileData.clerk_user_id,
        preferences: profileData.preferences,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Make actual API call to Directus
      const response = await directusRequest('/items/client_profiles', {
        method: 'POST',
        body: JSON.stringify(profileRecord)
      });

      console.log('✅ Client profile created in Directus:', response);
      return response.data;
      
    } catch (error) {
      console.error('❌ Failed to create client profile:', error);
      return null;
    }
  },

  /**
   * Update a stylist profile
   */
  async updateStylistProfile(profileId: string, profileData: Partial<SimpleStylist>): Promise<any> {
    try {
      console.log('🔧 Updating stylist profile...', { profileId });
      
      const response = await directusRequest(`/items/stylist_profiles/${profileId}`, {
        method: 'PATCH',
        body: JSON.stringify(profileData)
      });

      console.log('✅ Stylist profile updated in Directus:', response);
      return response.data;
      
    } catch (error) {
      console.error('❌ Failed to update stylist profile:', error);
      return null;
    }
  },

  async updateStylistLocation(clerkUserId: string, location: { address: string; latitude: number; longitude: number; }): Promise<any> {
    try {
      console.log('📍 Updating stylist location...', { clerkUserId });

      // Find the stylist profile by clerk_user_id
      const profiles = await directusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
      
      if (!profiles.data || profiles.data.length === 0) {
        throw new Error(`No stylist profile found for clerk_user_id: ${clerkUserId}`);
      }

      const profileId = profiles.data[0].id;

      const response = await directusRequest(`/items/stylist_profiles/${profileId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          business_address: location.address,
          location_latitude: location.latitude,
          location_longitude: location.longitude,
        })
      });

      console.log('✅ Stylist location updated in Directus:', response);
      return response.data;

    } catch (error) {
      console.error('❌ Failed to update stylist location:', error);
      return null;
    }
  },

  async getReviewsForStylist(stylistId: string): Promise<any[]> {
    try {
      console.log('📝 Fetching reviews for stylist...', { stylistId });
      const response = await directusRequest(`/items/reviews?filter[stylist][_eq]=${stylistId}`);
      console.log('✅ Fetched reviews:', response.data.length);
      return response.data || [];
    } catch (error) {
      console.error('❌ Failed to fetch reviews:', error);
      return [];
    }
  },

  /**
   * Get services for a stylist
   */
  async getServices(stylistId: number): Promise<SimpleService[]> {
    try {
      console.log('🔍 Fetching services for stylist...', { stylistId });
      const response = await directusRequest(`/items/stylist_profiles/${stylistId}?fields=services.services_id.*`);
      const services = response.data?.services?.map((s: any) => s.services_id) || [];
      console.log('✅ Fetched services:', services.length);
      return services;
    } catch (error) {
      console.error('❌ Failed to fetch services:', error);
      return [];
    }
  },

  /**
   * Create a new service
   */
  async createService(serviceData: Omit<SimpleService, 'id'>): Promise<any> {
    try {
      console.log('🔧 Creating service...', { name: serviceData.name });
      const response = await directusRequest('/items/services', {
        method: 'POST',
        body: JSON.stringify(serviceData)
      });
      console.log('✅ Service created:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Failed to create service:', error);
      return null;
    }
  },

  /**
   * Delete a service
   */
  async deleteService(serviceId: number): Promise<void> {
    try {
      console.log('🗑️ Deleting service...', { serviceId });
      await directusRequest(`/items/services/${serviceId}`, {
        method: 'DELETE'
      });
      console.log('✅ Service deleted');
    } catch (error) {
      console.error('❌ Failed to delete service:', error);
    }
  },

  /**
   * Update a service
   */
  async updateService(serviceId: number, serviceData: Partial<SimpleService>): Promise<any> {
    try {
      console.log('🔧 Updating service...', { serviceId });
      const response = await directusRequest(`/items/services/${serviceId}`, {
        method: 'PATCH',
        body: JSON.stringify(serviceData)
      });
      console.log('✅ Service updated:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Failed to update service:', error);
      return null;
    }
  },

  /**
   * Link a service to a stylist
   */
  async linkServiceToStylist(stylistId: number, serviceId: number): Promise<any> {
    try {
      console.log('🔗 Linking service to stylist...', { stylistId, serviceId });
      const response = await directusRequest('/items/stylist_profiles_services', {
        method: 'POST',
        body: JSON.stringify({
          stylist_profiles_id: stylistId,
          services_id: serviceId
        })
      });
      console.log('✅ Service linked to stylist:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Failed to link service to stylist:', error);
      return null;
    }
  },

  /**
   * Unlink a service from a stylist
   */
  async unlinkServiceFromStylist(junctionId: number): Promise<void> {
    try {
      console.log('🔓 Unlinking service from stylist...', { junctionId });
      await directusRequest(`/items/stylist_profiles_services/${junctionId}`, {
        method: 'DELETE'
      });
      console.log('✅ Service unlinked from stylist');
    } catch (error) {
      console.error('❌ Failed to unlink service from stylist:', error);
    }
  },

  /**
   * Get junction records for a stylist to find junction IDs
   */
  async getStylistServiceJunctions(stylistId: number): Promise<any[]> {
    try {
      console.log('🔍 Fetching stylist service junctions...', { stylistId });
      const response = await directusRequest(`/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}`);
      console.log('✅ Fetched service junctions:', response.data.length);
      return response.data || [];
    } catch (error) {
      console.error('❌ Failed to fetch service junctions:', error);
      return [];
    }
  },

  /**
   * Get bookings for a stylist
   */
  async getStylistBookings(stylistId: number): Promise<any[]> {
    try {
      console.log('📅 Fetching bookings for stylist...', { stylistId });
      const response = await directusRequest(`/items/bookings?filter[stylist_id][_eq]=${stylistId}&fields=*,client_id.*,service_id.*&sort=-date_created`);
      console.log('✅ Fetched bookings:', response.data.length);
      return response.data || [];
    } catch (error) {
      console.error('❌ Failed to fetch bookings:', error);
      return [];
    }
  },

  /**
   * Update booking status
   */
  async updateBookingStatus(bookingId: string, status: string): Promise<any> {
    try {
      console.log('🔄 Updating booking status...', { bookingId, status });
      const response = await directusRequest(`/items/bookings/${bookingId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      console.log('✅ Booking status updated');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to update booking status:', error);
      throw error;
    }
  },

  /**
   * Get reviews for a stylist
   */
  async getStylistReviews(stylistId: number): Promise<any[]> {
    try {
      console.log('⭐ Fetching reviews for stylist...', { stylistId });
      const response = await directusRequest(`/items/reviews?filter[stylist_id][_eq]=${stylistId}&fields=*,client_id.*,booking_id.*&sort=-date_created`);
      console.log('✅ Fetched reviews:', response.data.length);
      return response.data || [];
    } catch (error) {
      console.error('❌ Failed to fetch reviews:', error);
      return [];
    }
  },

  /**
   * Add review response
   */
  async addReviewResponse(reviewId: string, response: string): Promise<any> {
    try {
      console.log('💬 Adding review response...', { reviewId });
      const result = await directusRequest(`/items/reviews/${reviewId}`, {
        method: 'PATCH',
        body: JSON.stringify({ 
          stylist_response: response,
          response_date: new Date().toISOString()
        })
      });
      console.log('✅ Review response added');
      return result.data;
    } catch (error) {
      console.error('❌ Failed to add review response:', error);
      throw error;
    }
  },

  /**
   * Flag a review
   */
  async flagReview(reviewId: string): Promise<any> {
    try {
      console.log('🚩 Flagging review...', { reviewId });
      const result = await directusRequest(`/items/reviews/${reviewId}`, {
        method: 'PATCH',
        body: JSON.stringify({ 
          status: 'flagged',
          flagged_date: new Date().toISOString()
        })
      });
      console.log('✅ Review flagged');
      return result.data;
    } catch (error) {
      console.error('❌ Failed to flag review:', error);
      throw error;
    }
  },

  /**
   * Update stylist profile
   */
  async updateStylistProfile(stylistId: number, profileData: any): Promise<any> {
    try {
      console.log('👤 Updating stylist profile...', { stylistId, profileData });
      const result = await directusRequest(`/items/stylist_profiles/${stylistId}`, {
        method: 'PATCH',
        body: JSON.stringify(profileData)
      });
      console.log('✅ Stylist profile updated');
      return result.data;
    } catch (error) {
      console.error('❌ Failed to update stylist profile:', error);
      throw error;
    }
  },

  /**
   * Update user profile
   */
  async updateUserProfile(profileId: string, profileData: any): Promise<any> {
    try {
      console.log('👤 Updating user profile...', { profileId, profileData });
      const result = await directusRequest(`/items/profiles/${profileId}`, {
        method: 'PATCH',
        body: JSON.stringify(profileData)
      });
      console.log('✅ User profile updated');
      return result.data;
    } catch (error) {
      console.error('❌ Failed to update user profile:', error);
      throw error;
    }
  },

  /**
   * Get portfolio images for a stylist
   */
  async getPortfolioImages(stylistId: string): Promise<SimplePortfolioImage[]> {
    try {
      console.log('🖼️ Fetching portfolio images for stylist...', { stylistId });
      const response = await directusRequest(`/items/stylist_profiles/${stylistId}?fields=portfolio.*,portfolio.directus_files_id.id`);
      const images = response.data.portfolio.map((img: any) => ({
        id: img.id, // This is the junction record ID
        directus_files_id: img.directus_files_id.id,
        url: `${DIRECTUS_URL}/assets/${img.directus_files_id.id}`
      }));
      console.log('✅ Fetched portfolio images:', images.length);
      return images || [];
    } catch (error) {
      console.error('❌ Failed to fetch portfolio images:', error);
      return [];
    }
  },

  /**
   * Upload a portfolio image
   */
  async uploadPortfolioImage(stylistId: string, image: File): Promise<any> {
    try {
      console.log('📤 Uploading portfolio image...', { stylistId, imageName: image.name });
      const formData = new FormData();
      formData.append('file', image);

      const fileResponse = await fetch(`${DIRECTUS_URL}/files`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        },
        body: formData,
      });

      if (!fileResponse.ok) {
        throw new Error('Failed to upload file');
      }

      const fileData = await fileResponse.json();

      const response = await directusRequest(`/items/stylist_profiles/${stylistId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          portfolio: {
            create: [
              {
                directus_files_id: fileData.data.id
              }
            ],
            update: [],
            delete: []
          }
        })
      });

      console.log('✅ Image uploaded and linked to stylist profile');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to upload portfolio image:', error);
      return null;
    }
  },

  /**
   * Unlink a portfolio image from a stylist
   */
  async unlinkPortfolioImage(stylistId: string, portfolioImageId: number): Promise<void> {
    try {
      console.log('🗑️ Unlinking portfolio image...', { stylistId, portfolioImageId });
      await directusRequest(`/items/stylist_profiles/${stylistId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          portfolio: {
            delete: [portfolioImageId]
          }
        })
      });
      console.log('✅ Portfolio image unlinked');
    } catch (error) {
      console.error('❌ Failed to unlink portfolio image:', error);
    }
  },

  /**
   * Update business hours for a stylist
   */
  async updateBusinessHours(stylistId: string, businessHours: SimpleBusinessHours): Promise<any> {
    try {
      console.log('🏢 Updating business hours for stylist...', { stylistId });
      const response = await directusRequest(`/items/stylist_profiles/${stylistId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ availability: businessHours })
      });
      console.log('✅ Business hours updated');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to update business hours:', error);
      return null;
    }
  },

  /**
   * Upload a cover image for a stylist
   */
  async uploadCoverImage(stylistId: string, image: File): Promise<any> {
    try {
      console.log('📤 Uploading cover image...', { stylistId, imageName: image.name });
      const formData = new FormData();
      formData.append('file', image);

      const fileResponse = await fetch(`${DIRECTUS_URL}/files`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        },
        body: formData,
      });

      if (!fileResponse.ok) {
        throw new Error('Failed to upload cover image file');
      }

      const fileData = await fileResponse.json();

      const response = await directusRequest(`/items/stylist_profiles/${stylistId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          cover_image: fileData.data.id
        })
      });

      console.log('✅ Cover image uploaded and linked to stylist profile');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to upload cover image:', error);
      return null;
    }
  },

  /**
   * Upload multiple portfolio images for a stylist
   */
  async uploadMultiplePortfolioImages(stylistId: string, images: File[]): Promise<any> {
    try {
      console.log('📤 Uploading multiple portfolio images...', { stylistId, count: images.length });
      
      const uploadedFiles = [];
      
      // Upload each file
      for (const image of images) {
        const formData = new FormData();
        formData.append('file', image);

        const fileResponse = await fetch(`${DIRECTUS_URL}/files`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          },
          body: formData,
        });

        if (!fileResponse.ok) {
          throw new Error(`Failed to upload file: ${image.name}`);
        }

        const fileData = await fileResponse.json();
        uploadedFiles.push({ directus_files_id: fileData.data.id });
      }

      // Link all uploaded files to the stylist profile
      const response = await directusRequest(`/items/stylist_profiles/${stylistId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          portfolio: {
            create: uploadedFiles,
            update: [],
            delete: []
          }
        })
      });

      console.log('✅ Multiple portfolio images uploaded and linked to stylist profile');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to upload multiple portfolio images:', error);
      return null;
    }
  }
};