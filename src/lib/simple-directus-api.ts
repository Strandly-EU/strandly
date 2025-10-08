export interface SimpleStylist {
  id: string;
  user_id: string;
  ratings: number;
  availability: any;
  badges: string[];
  business_name?: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  stylist_name?: string;
  stylist_profile_picture_url?: string;
  years_experience?: number;
  experience_description?: string;
  total_bookings: number;
  social_instagram?: string;
  social_facebook?: string;
  social_website?: string;
  cover_image?: string;
  portfolio: any[];
  clerk_user_id?: string;
  specialities?: string[];
  achievements?: string[];
  bio?: string;
  headline?: string;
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
  id: string;
  name: string;
  description: string;
  price: number;
  duration: number;
  category: string;
  is_active: boolean;
  stylist_id: string;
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
    body: options.body && typeof options.body === 'string' ? options.body.slice(0, 200) : undefined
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

      const response = await directusRequest(`/items/stylist_profiles/${stylistId}?fields=*,user_id.*,cover_image,portfolio.directus_files_id`);
      const stylistProfile = response.data;

      if (!stylistProfile) {
        console.log('📭 No stylist found with that ID');
        return null;
      }

      const user = stylistProfile.user_id;

      if (!user) {
        console.error('❌ Stylist profile is missing a linked user:', stylistProfile.id);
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

      // Get stylist profiles with high ratings or is_featured
      const response = await directusRequest(`/items/stylist_profiles?filter[ratings][_gte]=4&limit=${limit}`);
      const stylists = response.data || [];

      if (stylists.length === 0) {
        console.log('📭 No featured stylists found in database');
        return [];
      }

      const featuredStylists: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          const userResponse = await directusRequest(`/items/user_profiles?filter[id][_eq]=${stylist.clerk_user_id}`);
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
      const response = await directusRequest(`/items/stylist_profiles?${filterQuery}&limit=${limit}`);
      const stylists = response.data || [];

      if (stylists.length === 0) {
        console.log('📭 No search results found in database');
        return [];
      }

      const searchResults: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          const userResponse = await directusRequest(`/items/user_profiles?filter[id][_eq]=${stylist.clerk_user_id}`);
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
    phone_number: string;
    user_type: 'client' | 'stylist' | 'admin';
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
      console.error('❌ Failed to create user profile:', error);
      return null;
    }
  },

  /**
   * Update a user profile
   */
  async updateUserProfile(userId: string, userData: Partial<SimpleProfile>): Promise<any> {
    try {
      console.log('🔧 Updating user profile...', { userId });
      
      const response = await directusRequest(`/items/user_profiles/${userId}`, {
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
      
      const profileRecord = {
        clerk_user_id: profileData.clerk_user_id,
        business_name: profileData.business_name,
        stylist_name: profileData.stylist_name,
        business_address: profileData.business_address,
        business_phone: profileData.business_phone,
        ratings: profileData.ratings,
        badges: profileData.badges,
        bio: profileData.bio,
        head_line: profileData.head_line,
        is_featured: profileData.is_featured,
        is_verified: profileData.is_verified,
        is_top_rated: profileData.is_top_rated,
        status: profileData.status,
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
  async getServices(stylistId: string): Promise<SimpleService[]> {
    try {
      console.log('🔍 Fetching services for stylist...', { stylistId });
      const response = await directusRequest(`/items/stylist_profiles/${stylistId}?fields=services.services_id.*`);
      const services = response.data.services.map((s: any) => s.services_id);
      console.log('✅ Fetched services:', services.length);
      return services || [];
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
  async deleteService(serviceId: string): Promise<void> {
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
  async updateService(serviceId: string, serviceData: Partial<SimpleService>): Promise<any> {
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
  }
};