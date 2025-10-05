// Simple Directus API client using fetch directly to avoid SDK version conflicts

// Simple types for working with existing data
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
  is_top_rated: boolean;
  cover_image_url?: string;
  gallery_images: any[];
  unified_user_id?: string;
}

export interface SimpleProfile {
  id: string; // Changed to string for UUID
  user_id: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  profile_picture?: string;
  bio?: string;
  date_created: string;
  date_updated?: string;
}

export interface StylistWithProfile {
  stylist: SimpleStylist;
  profile: SimpleProfile;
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
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`Directus API error: ${response.status} - ${errorData.errors?.[0]?.message || response.statusText}`);
  }

  return response.json();
}

export const simpleDirectusApi = {
  /**
   * Get all stylists with their profile data
   */
  async getStylists(): Promise<StylistWithProfileData[]> {
    try {
      console.log('🔍 Fetching stylists...');

      // Get all stylist profiles from the unified structure
      const response = await directusRequest('/items/stylist_profiles');
      const stylists = response.data || [];
      console.log('📊 Found stylist profiles:', stylists.length);

      if (stylists.length === 0) {
        console.log('📭 No stylist profiles found in database');
        return [];
      }

      const stylistsWithProfiles: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          // Get unified user for this stylist
          const userResponse = await directusRequest(`/items/unified_users?filter[id][_eq]=${stylist.unified_user_id}`);
          const users = userResponse.data || [];

          if (users && users.length > 0) {
            const user = users[0];
            stylistsWithProfiles.push({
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
          console.warn(`Failed to get user for stylist ${stylist.unified_user_id}:`, error);
        }
      }

      console.log('✅ Stylists with profiles:', stylistsWithProfiles.length);
      return stylistsWithProfiles;
    } catch (error) {
      console.error('❌ Failed to fetch stylists:', error);
      return [];
    }
  },

  /**
   * Get featured stylists
   */
  async getFeaturedStylists(limit: number = 6): Promise<StylistWithProfileData[]> {
    try {
      console.log('⭐ Fetching featured stylists...');

      // Get stylist profiles with high ratings or is_featured
      const response = await directusRequest(`/items/stylist_profiles?filter[_or][0][ratings][_gte]=4.5&filter[_or][1][is_featured][_eq]=true&limit=${limit}`);
      const stylists = response.data || [];

      if (stylists.length === 0) {
        console.log('📭 No featured stylists found in database');
        return [];
      }

      const featuredStylists: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          const userResponse = await directusRequest(`/items/unified_users?filter[id][_eq]=${stylist.unified_user_id}`);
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
          console.warn(`Failed to get user for featured stylist ${stylist.unified_user_id}:`, error);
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
          const userResponse = await directusRequest(`/items/unified_users?filter[id][_eq]=${stylist.unified_user_id}`);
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
          console.warn(`Failed to get user for search result ${stylist.unified_user_id}:`, error);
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
   * Create a unified user
   */
  async createUnifiedUser(userData: {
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
      console.log('🔧 Creating unified user...', { email: userData.email, user_type: userData.user_type });
      
      const userRecord = {
        id: userData.id,
        email: userData.email,
        first_name: userData.first_name,
        last_name: userData.last_name,
        phone_number: userData.phone_number,
        user_type: userData.user_type,
        status: userData.status,
        bio: userData.bio || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Make actual API call to Directus
      const response = await directusRequest('/items/unified_users', {
        method: 'POST',
        body: JSON.stringify(userRecord)
      });

      console.log('✅ Unified user created in Directus:', response);
      return response.data;
      
    } catch (error) {
      console.error('❌ Failed to create unified user:', error);
      return null;
    }
  },

  /**
   * Create a stylist profile
   */
  async createStylistProfile(profileData: {
    unified_user_id: string;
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
      console.log('🔧 Creating stylist profile...', { unified_user_id: profileData.unified_user_id, business_name: profileData.business_name });
      
      const profileRecord = {
        unified_user_id: profileData.unified_user_id,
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
    unified_user_id: string;
    preferences: {
      hair_type?: string;
      hair_concerns?: string;
      favorite_styles?: string;
    };
  }): Promise<any> {
    try {
      console.log('🔧 Creating client profile...', { unified_user_id: profileData.unified_user_id });
      
      const profileRecord = {
        unified_user_id: profileData.unified_user_id,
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
  }
};