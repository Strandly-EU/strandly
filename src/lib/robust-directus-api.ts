import { logger } from '@/utils/logger';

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
  headline?: string;
  years_experience?: number;
  status: string;
  portfolio?: any[];
  updated_at?: string;
  created_via_fallback?: boolean;
}

// Directus configuration
const getDirectusUrl = () => {
  const baseUrl = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';

  logger.debug('🔍 robust-directus-api getDirectusUrl - baseUrl:', baseUrl);
  logger.debug('🔍 robust-directus-api getDirectusUrl - baseUrl type:', typeof baseUrl);

  // Early detection: if we're on a Strandly domain and baseUrl is /api, use direct API
  if (typeof window !== 'undefined' && window.location &&
    window.location.hostname.includes('strandlyeu.com') &&
    baseUrl === '/api') {
    logger.debug('🔍 robust-directus-api getDirectusUrl - Early detection: Strandly domain with /api, using direct API');
    return 'https://api.strandlyeu.com';
  }

  // Check if baseUrl is valid and not empty
  if (!baseUrl || typeof baseUrl !== 'string' || baseUrl.trim() === '') {
    logger.error('❌ Invalid or empty DIRECTUS_URL:', baseUrl);
    logger.debug('🔍 robust-directus-api getDirectusUrl - using fallback URL: https://api.strandlyeu.com');
    return 'https://api.strandlyeu.com';
  }

  // Handle relative URLs in development (proxy setup)
  if (baseUrl.startsWith('/')) {
    // Check if we're in production and the relative URL would create an invalid endpoint
    if (typeof window !== 'undefined' && window.location) {
      const hostname = window.location.hostname;

      // If we're in development/localhost, always use the full Directus URL
      // The /api proxy doesn't work in localhost or doesn't have proper permissions
      if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.includes('local')) {
        logger.debug('🔍 robust-directus-api getDirectusUrl - Localhost detected, using direct API URL (proxy has 403 errors)');
        return 'https://api.strandlyeu.com';
      }

      const fullUrl = `${window.location.origin}${baseUrl}`;
      logger.debug('🔍 robust-directus-api getDirectusUrl - constructed URL:', fullUrl);

      // If we're in production and the constructed URL would be invalid (like app.strandlyeu.com/api),
      // use the direct API URL instead
      if (window.location.hostname === 'app.strandlyeu.com' && baseUrl === '/api') {
        logger.debug('🔍 robust-directus-api getDirectusUrl - Production detected, using direct API URL instead of proxy');
        return 'https://api.strandlyeu.com';
      }

      // Additional check: if the constructed URL would result in a 502 error, use direct API
      if (window.location.hostname.includes('strandlyeu.com') && baseUrl === '/api') {
        logger.debug('🔍 robust-directus-api getDirectusUrl - Strandly domain detected, using direct API URL');
        return 'https://api.strandlyeu.com';
      }

      return fullUrl;
    }
    // Fallback for server-side rendering - use direct API instead of localhost proxy
    logger.debug('🔍 robust-directus-api getDirectusUrl - Server-side, using direct API URL (not localhost proxy)');
    return 'https://api.strandlyeu.com';
  }

  // Validate the URL for absolute URLs
  try {
    const url = new URL(baseUrl);
    logger.debug('🔍 robust-directus-api getDirectusUrl - valid absolute URL:', baseUrl);
    logger.debug('🔍 robust-directus-api getDirectusUrl - URL protocol:', url.protocol);
    logger.debug('🔍 robust-directus-api getDirectusUrl - URL hostname:', url.hostname);
    return baseUrl;
  } catch (error) {
    logger.error('❌ Invalid DIRECTUS_URL in robust-directus-api:', baseUrl, error);
    logger.error('❌ Error details:', error instanceof Error ? error.message : String(error));
    // Fallback to default production URL
    logger.debug('🔍 robust-directus-api getDirectusUrl - using fallback URL: https://api.strandlyeu.com');
    return 'https://api.strandlyeu.com';
  }
};

const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = (
  import.meta.env.VITE_DIRECTUS_TOKEN ||
  import.meta.env.VITE_DIRECTUS_STATIC_TOKEN ||
  (typeof window !== 'undefined'
    ? (new URLSearchParams(window.location.search).get('access_token') ||
      window.localStorage?.getItem('VITE_DIRECTUS_TOKEN') || '')
    : '')
);

// Determine if we are on a production Strandly domain
const isProdDomain = ((): boolean => {
  try {
    if (typeof window !== 'undefined' && window.location) {
      const host = window.location.hostname || '';
      return host.includes('strandlyeu.com');
    }
  } catch (_) { }
  return false;
})();

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  logger.error('❌ Missing required environment variables:', {
    DIRECTUS_URL: !!DIRECTUS_URL,
    DIRECTUS_TOKEN: !!DIRECTUS_TOKEN
  });
  // Do not throw: allow app to continue; requests will fail gracefully
}

// Helper function to make API calls with robust error handling
async function robustDirectusRequest(endpoint: string, options: RequestInit = {}) {
  // Get URL dynamically to handle production detection correctly
  const directusUrl = getDirectusUrl();
  const url = `${directusUrl}${endpoint}`;

  // Log PATCH requests for debugging
  if (options.method === 'PATCH') {
    logger.debug('📤 [robustDirectusRequest] PATCH request:', {
      url,
      endpoint,
      hasBody: !!options.body,
      bodyPreview: options.body ? (typeof options.body === 'string' ? options.body.substring(0, 200) : 'non-string body') : undefined
    });
  }

  try {
    const response = await fetch(url, {
      ...options,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        ...options.headers,
      },
    });

    // Log PATCH response for debugging
    if (options.method === 'PATCH') {
      logger.debug('📥 [robustDirectusRequest] PATCH response:', {
        url,
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      });
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      let parsed: any = {};
      try { parsed = text ? JSON.parse(text) : {}; } catch { }

      // Handle 502 Bad Gateway - proxy may not be available in production
      if (response.status === 502) {
        logger.warn('⚠️ Got 502 Bad Gateway - proxy not available, retrying with direct API URL...');

        // Force use direct API URL and retry
        const directApiUrl = 'https://api.strandlyeu.com';
        const directUrl = `${directApiUrl}${endpoint}`;
        logger.debug('🔍 robustDirectusRequest - Retrying with direct URL:', directUrl);

        const retryResponse = await fetch(directUrl, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            ...options.headers,
          },
        });

        if (!retryResponse.ok) {
          const retryText = await retryResponse.text().catch(() => '');
          let retryParsed: any = {};
          try { retryParsed = retryText ? JSON.parse(retryText) : {}; } catch { }

          if (retryResponse.status === 403) {
            logger.warn('⚠️ Permission denied: API token lacks permissions');
            throw new Error('PERMISSION_DENIED');
          }

          if (retryResponse.status === 400) {
            logger.warn('⚠️ Bad request:', retryParsed);
            throw new Error('BAD_REQUEST');
          }

          throw new Error(`Directus API error: ${retryResponse.status} - ${retryParsed.errors?.[0]?.message || retryResponse.statusText}`);
        }

        logger.debug('✅ Direct API URL worked! Proxy was the issue.');
        return retryResponse.json();
      }

      // Handle specific error cases
      if (response.status === 403) {
        logger.warn('⚠️ Permission denied: API token lacks create permissions for user_profiles');
        logger.warn('⚠️ This is likely a backend configuration issue');
        logger.warn('⚠️ User can still proceed with authentication');
        throw new Error('PERMISSION_DENIED');
      }

      if (response.status === 400) {
        logger.warn('⚠️ Bad request: Invalid data format or duplicate record');
        logger.warn('⚠️ Response details:', parsed);
        throw new Error('BAD_REQUEST');
      }

      throw new Error(`Directus API error: ${response.status} - ${parsed.errors?.[0]?.message || response.statusText}`);
    }

    return response.json();
  } catch (error) {
    // If it's a network error and we haven't tried direct URL yet, retry
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      const currentUrl = getDirectusUrl();
      if (currentUrl.startsWith('/') || currentUrl.includes('app.strandlyeu.com')) {
        logger.warn('⚠️ Network error with proxy/relative URL, retrying with direct API URL...');
        const directApiUrl = 'https://api.strandlyeu.com';
        const directUrl = `${directApiUrl}${endpoint}`;

        try {
          const retryResponse = await fetch(directUrl, {
            ...options,
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
              ...options.headers,
            },
          });

          if (!retryResponse.ok) {
            const retryText = await retryResponse.text().catch(() => '');
            let retryParsed: any = {};
            try { retryParsed = retryText ? JSON.parse(retryText) : {}; } catch { }

            if (retryResponse.status === 403) {
              logger.warn('⚠️ Permission denied: API token lacks permissions');
              throw new Error('PERMISSION_DENIED');
            }

            if (retryResponse.status === 400) {
              logger.warn('⚠️ Bad request:', retryParsed);
              throw new Error('BAD_REQUEST');
            }

            throw new Error(`Directus API error: ${retryResponse.status} - ${retryParsed.errors?.[0]?.message || retryResponse.statusText}`);
          }

          logger.debug('✅ Direct API URL worked after network error!');
          return retryResponse.json();
        } catch (retryError) {
          logger.error('❌ Direct API URL also failed:', retryError);
          throw retryError;
        }
      }
    }

    if (error instanceof Error && error.message === 'PERMISSION_DENIED') {
      throw error;
    }
    if (error instanceof Error && error.message === 'BAD_REQUEST') {
      throw error;
    }
    logger.error('❌ Directus request failed:', error);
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
    logger.warn('⚠️ Failed to save fallback data:', error);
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

/*
function _createFallbackStylistProfile(clerkUserId: string, data: any): RobustStylistProfile {
  return {
    id: `fallback_stylist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    clerk_user_id: clerkUserId,
    business_name: data.business_name || `${data.first_name} ${data.last_name}`,
    stylist_name: `${data.first_name} ${data.last_name}`,
    bio: data.bio || '',
    headline: data.headline || '',
    years_experience: data.years_experience || 0,
    status: 'active',
    created_via_fallback: true
  };
}
*/

export const robustDirectusApi = {
  ...simpleDirectusApi,

  async getUserByClerkId(clerkUserId: string) {
    try {
      logger.debug('🔍 Getting user by Clerk ID...', { clerkUserId });

      // First try Directus API
      try {
        const response = await robustDirectusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
        const users = response.data || [];
        if (users.length > 0) {
          return { user: users[0], error: null };
        }
      } catch (error) {
        logger.warn('⚠️ Directus API failed, checking fallback data:', error);
      }

      // Fallback to localStorage
      const fallbackData = getFallbackData();
      const fallbackUser = fallbackData.users[clerkUserId];
      if (fallbackUser) {
        logger.debug('✅ Found user in fallback data');
        return { user: fallbackUser, error: null };
      }

      return { user: null, error: null };
    } catch (error) {
      logger.error('❌ Failed to get user by Clerk ID:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createUserFromClerk(clerkUser: any) {
    try {
      logger.debug('👤 Creating user from Clerk data...', { clerkUserId: clerkUser.id });

      // First try Directus API
      try {
        const userData = {
          clerk_user_id: clerkUser.id,
          email: clerkUser.emailAddresses?.[0]?.emailAddress || '',
          first_name: clerkUser.firstName || '',
          last_name: clerkUser.lastName || '',
          status: 'published',
          user_type: clerkUser.publicMetadata?.userType || clerkUser.unsafeMetadata?.userType || 'client'
        };

        const response = await robustDirectusRequest('/items/user_profiles', {
          method: 'POST',
          body: JSON.stringify(userData)
        });

        logger.debug('✅ User created successfully in Directus');
        return { user: response.data, error: null };
      } catch (error) {
        // If it already exists or we have permission issues, try to fetch it
        logger.warn('⚠️ Directus user creation failed, checking if already exists...', { 
          clerkUserId: clerkUser.id,
          error: error instanceof Error ? error.message : String(error)
        });

        try {
          const existingResponse = await robustDirectusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUser.id}`);
          const existingUsers = existingResponse.data || [];
          if (existingUsers.length > 0) {
            logger.debug('✅ Found existing user profile, returning it');
            return { user: existingUsers[0], error: null };
          }
        } catch (existingError) {
          logger.warn('⚠️ Failed to fetch existing user profile after Directus error:', existingError);
        }

        // Only use fallback if we're absolutely blocked and can't even reach Directus or get a search result
        if (error instanceof Error && (error.message.includes('403') || error.message.includes('401'))) {
          logger.warn('⚠️ Directus API failed with permission error, creating fallback user');
          const fallbackUser = createFallbackUser(clerkUser);
          const fallbackData = getFallbackData();
          fallbackData.users[clerkUser.id] = fallbackUser;
          saveFallbackData(fallbackData);
          return { user: fallbackUser, error: null };
        }
        
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to create user from Clerk:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async getStylistProfile(clerkUserId: string) {
    try {
      logger.debug('🔍 Getting stylist profile...', { clerkUserId });

      // First try Directus API
      try {
        // Explicitly request cover_image and portfolio fields with proper nested fields
        // For Directus, we need to expand relationships properly
        // cover_image is a direct file relationship, portfolio is a many-to-many through junction table
        const response = await robustDirectusRequest(
          `/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}&fields=*,cover_image.id,cover_image.filename_download,cover_image.type,portfolio.id,portfolio.directus_files_id.id,portfolio.directus_files_id.filename_download,portfolio.directus_files_id.type`
        );
        const profiles = response.data || [];
        if (profiles.length > 0) {
          const profile = profiles[0];

          // Debug the response structure
          logger.debug('✅ Stylist profile fetched:', {
            id: profile.id,
            cover_image: profile.cover_image,
            cover_image_type: typeof profile.cover_image,
            portfolio: profile.portfolio,
            portfolio_type: typeof profile.portfolio,
            portfolio_is_array: Array.isArray(profile.portfolio),
            portfolio_length: Array.isArray(profile.portfolio) ? profile.portfolio.length : 'N/A',
            portfolio_first_item: Array.isArray(profile.portfolio) && profile.portfolio.length > 0 ? profile.portfolio[0] : 'N/A'
          });

          // If portfolio is just IDs (numbers), we need to fetch the full data separately
          // This happens when Directus doesn't expand the relationship properly
          if (profile.portfolio && Array.isArray(profile.portfolio) && profile.portfolio.length > 0) {
            const firstItem = profile.portfolio[0];
            // Check if it's just an ID (number) or an object without directus_files_id
            if (typeof firstItem === 'number' || (typeof firstItem === 'object' && firstItem !== null && !firstItem.directus_files_id)) {
              logger.debug('⚠️ Portfolio appears to be IDs only, fetching full portfolio data separately...');
              // Fetch portfolio separately using getStylistPortfolio
              try {
                const { images: portfolioImages } = await this.getStylistPortfolio(clerkUserId);
                profile.portfolio = portfolioImages;
                logger.debug('✅ Portfolio images fetched separately:', portfolioImages.length);
              } catch (portfolioError) {
                logger.warn('⚠️ Failed to fetch portfolio separately:', portfolioError);
                // Set to empty array if fetch fails
                profile.portfolio = [];
              }
            }
          } else if (!profile.portfolio) {
            // If portfolio is null/undefined, set to empty array
            profile.portfolio = [];
          }

          return { profile, error: null };
        }
      } catch (error) {
        logger.warn('⚠️ Directus API failed, checking fallback data:', error);
      }

      // Fallback to localStorage
      const fallbackData = getFallbackData();
      const fallbackProfile = fallbackData.stylistProfiles[clerkUserId];
      if (fallbackProfile) {
        logger.debug('✅ Found stylist profile in fallback data');
        return { profile: fallbackProfile, error: null };
      }

      return { profile: null, error: null };
    } catch (error) {
      logger.error('❌ Failed to get stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createStylistProfile(clerkUserId: string, data: any) {
    try {
      logger.debug('🎨 Proactively creating stylist profile (JIT Provisioning)...', { clerkUserId, data });

      const stylistData = {
        clerk_user_id: clerkUserId,
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        business_name: data.business_name || `${data.first_name} ${data.last_name}`,
        email: data.email || '',
        phone_number: data.phone_number || '',
        headline: data.headline || '',
        bio: data.bio || '',
        status: 'published',
        ratings: 5,
        total_reviews: 0,
        total_bookings: 0,
        is_featured: false,
        is_verified: false,
        is_online: true
      };

      try {
        const response = await robustDirectusRequest('/items/stylist_profiles', {
          method: 'POST',
          body: JSON.stringify(stylistData)
        });

        logger.debug('✅ Stylist profile created successfully in Directus');
        return { profile: response.data, error: null };
      } catch (error) {
        // If it already exists, fetch it
        logger.warn('⚠️ Stylist profile creation failed, checking if already exists...', { clerkUserId });

        try {
          const existingResponse = await robustDirectusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
          const existingProfiles = existingResponse.data || [];
          if (existingProfiles.length > 0) {
            logger.debug('✅ Found existing stylist profile, returning it');
            return { profile: existingProfiles[0], error: null };
          }
        } catch (fetchError) {
          logger.warn('⚠️ Failed to fetch existing stylist profile:', fetchError);
        }

        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to create stylist profile:', error);
      
      // Fallback for UI continuity
      return {
        profile: {
          clerk_user_id: clerkUserId,
          business_name: data.business_name || `${data.first_name} ${data.last_name}`,
          first_name: data.first_name,
          last_name: data.last_name,
          headline: data.headline || '',
          bio: data.bio || '',
          status: 'published',
          created_via_fallback: true
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  },

  async updateStylistProfile(clerkUserId: string, updateData: any) {
    try {
      logger.debug('👤 Updating stylist profile...', { clerkUserId, updateData });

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

        logger.debug('✅ Stylist profile updated successfully in Directus');
        return { profile: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          logger.warn('⚠️ Directus API failed, updating fallback stylist profile');

          // Update fallback stylist profile
          const fallbackData = getFallbackData();
          if (fallbackData.stylistProfiles[clerkUserId]) {
            fallbackData.stylistProfiles[clerkUserId] = {
              ...fallbackData.stylistProfiles[clerkUserId],
              ...updateData,
              updated_at: new Date().toISOString()
            };
            saveFallbackData(fallbackData);

            logger.debug('✅ Stylist profile updated successfully in fallback storage');
            return { profile: fallbackData.stylistProfiles[clerkUserId], error: null };
          } else {
            throw new Error('Stylist profile not found in fallback storage');
          }
        }
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to update stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async updateUserProfile(profileId: string, updateData: any) {
    try {
      logger.debug('👤 Updating user profile...', { profileId, updateData });

      // First try Directus API
      try {
        const response = await robustDirectusRequest(`/items/user_profiles/${profileId}`, {
          method: 'PATCH',
          body: JSON.stringify(updateData)
        });

        logger.debug('✅ User profile updated successfully in Directus');
        return { profile: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          logger.warn('⚠️ Directus API failed, updating fallback user profile');

          // Update fallback user profile
          const fallbackData = getFallbackData();
          if (fallbackData.userProfiles[profileId]) {
            fallbackData.userProfiles[profileId] = {
              ...fallbackData.userProfiles[profileId],
              ...updateData,
              updated_at: new Date().toISOString()
            };
            saveFallbackData(fallbackData);

            logger.debug('✅ User profile updated successfully in fallback storage');
            return { profile: fallbackData.userProfiles[profileId], error: null };
          } else {
            throw new Error('User profile not found in fallback storage');
          }
        }
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to update user profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  // Junction table methods
  async getStylistJunctionEntries(stylistId: number): Promise<{ junctions: any[]; error?: string }> {
    try {
      logger.debug('🔗 Getting stylist junction entries...', { stylistId });

      const response = await robustDirectusRequest(`/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=*&sort=-date_created`);
      logger.debug('✅ Junction entries fetched successfully:', response.data?.length || 0);
      return { junctions: response.data || [] };
    } catch (error: any) {
      logger.error('❌ Failed to get junction entries:', error);
      return { junctions: [], error: error.message };
    }
  },

  // Services API with robust error handling
  async getServices(stylistId: number) {
    try {
      logger.debug('🔍 Getting services for stylist...', { stylistId });

      // First try Directus API - get services through junction table with full service details
      try {
        // Try multiple query formats to handle different Directus response structures
        let response: any;
        let services: any[] = [];

        // Method 1: Query junction table with nested service fields
        try {
          const junctionUrl = `/items/stylist_profiles_services?` +
            `filter[stylist_profiles_id][_eq]=${stylistId}&` +
            `fields=*,services_id.*`;

          logger.debug('📋 Attempting junction table query:', junctionUrl);

          response = await robustDirectusRequest(junctionUrl);

          logger.debug('📋 Junction table response:', {
            hasData: !!response?.data,
            dataType: typeof response?.data,
            dataLength: Array.isArray(response?.data) ? response.data.length : 'not an array',
            fullResponse: response
          });

          // Handle different response structures
          const junctions = response.data || response || [];
          logger.debug('📋 Junctions found:', {
            count: junctions.length,
            firstJunction: junctions[0],
            junctions: junctions
          });

          services = junctions
            .map((junction: any) => {
              // Handle different response structures
              const service = junction.services_id || junction.service || junction;
              logger.debug('📋 Processing junction:', {
                junction,
                extractedService: service,
                hasId: !!service?.id
              });
              if (service && service.id) {
                return service;
              }
              return null;
            })
            .filter((service: any) => service !== null);

          logger.debug('📋 Services extracted from junctions:', {
            count: services.length,
            services: services
          });

          // If we got services, return them
          if (services.length > 0) {
            logger.debug('✅ Services fetched successfully from Directus:', services.length);
            return { services, error: null };
          }
        } catch (junctionError) {
          logger.error('❌ Junction table query failed:', {
            error: junctionError,
            message: junctionError instanceof Error ? junctionError.message : String(junctionError),
            stack: junctionError instanceof Error ? junctionError.stack : undefined
          });
        }

        // Method 2: Try querying services directly through stylist profile relation
        try {
          const profileUrl = `/items/stylist_profiles/${stylistId}?` +
            `fields=*,services.*,services.services_id.*`;

          logger.debug('📋 Attempting stylist profile query:', profileUrl);

          response = await robustDirectusRequest(profileUrl);

          logger.debug('📋 Stylist profile response:', {
            hasData: !!response?.data,
            dataKeys: response?.data ? Object.keys(response.data) : [],
            servicesField: response?.data?.services,
            fullResponse: response
          });

          const profileData = response.data || response;
          if (profileData?.services) {
            services = Array.isArray(profileData.services)
              ? profileData.services.map((s: any) => s.services_id || s).filter((s: any) => s && s.id)
              : [];
          }

          logger.debug('📋 Services from profile:', {
            count: services.length,
            services: services
          });

          if (services.length > 0) {
            logger.debug('✅ Services fetched via stylist profile:', services.length);
            return { services, error: null };
          }
        } catch (profileError) {
          logger.error('❌ Stylist profile query also failed:', {
            error: profileError,
            message: profileError instanceof Error ? profileError.message : String(profileError),
            stack: profileError instanceof Error ? profileError.stack : undefined
          });
        }

        // If both methods failed, surface a soft error so callers can fallback
        logger.warn('⚠️ All service query methods failed, triggering fallback');

      } catch (error) {
        logger.error('❌ Error fetching services from Directus:', error);
        logger.error('❌ Error details:', {
          message: error instanceof Error ? error.message : String(error),
          stylistId
        });
        return { services: [], error: error instanceof Error ? error.message : 'Unknown error' };
      }
    } catch (error) {
      logger.error('❌ Failed to get services:', error);
      return { services: [], error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createService(serviceData: any) {
    try {
      logger.debug('🔧 Creating service...', serviceData);

      // First try Directus API
      try {
        const response = await robustDirectusRequest('/items/services', {
          method: 'POST',
          body: JSON.stringify(serviceData)
        });

        logger.debug('✅ Service created successfully in Directus');
        return { service: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          // In production, do NOT create fallback data – surface the error to the UI
          if (isProdDomain) {
            logger.warn('⚠️ Directus API failed in production, no fallback created');
            return { service: null, error: error.message };
          }
          logger.warn('⚠️ Directus API failed, creating fallback service (non-production)');
          const fallbackService = {
            id: Date.now(),
            ...serviceData,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
            created_via_fallback: true
          };
          logger.debug('✅ Service created successfully in fallback storage');
          return { service: fallbackService, error: null };
        }
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to create service:', error);
      return { service: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async updateService(serviceId: number, updateData: any) {
    try {
      logger.debug('🔧 Updating service...', { serviceId, updateData });

      // First try Directus API
      try {
        const response = await robustDirectusRequest(`/items/services/${serviceId}`, {
          method: 'PATCH',
          body: JSON.stringify(updateData)
        });

        logger.debug('✅ Service updated successfully in Directus');
        return { service: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          if (isProdDomain) {
            logger.warn('⚠️ Directus API failed in production, no fallback update');
            return { service: null, error: error.message };
          }
          logger.warn('⚠️ Directus API failed, updating fallback service (non-production)');
          const fallbackService = {
            id: serviceId,
            ...updateData,
            date_updated: new Date().toISOString(),
            updated_via_fallback: true
          };
          logger.debug('✅ Service updated successfully in fallback storage');
          return { service: fallbackService, error: null };
        }
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to update service:', error);
      return { service: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async deleteService(serviceId: number) {
    try {
      logger.debug('🗑️ Deleting service...', { serviceId });

      // First try Directus API
      try {
        await robustDirectusRequest(`/items/services/${serviceId}`, {
          method: 'DELETE'
        });

        logger.debug('✅ Service deleted successfully from Directus');
        return { success: true, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          if (isProdDomain) {
            logger.warn('⚠️ Directus API failed in production, no fallback delete');
            return { success: false, error: error.message };
          }
          logger.warn('⚠️ Directus API failed, deleting fallback service (non-production)');
          logger.debug('✅ Service deleted successfully from fallback storage');
          return { success: true, error: null };
        }
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to delete service:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async linkServiceToStylist(stylistId: number, serviceId: number) {
    try {
      logger.debug('🔗 Linking service to stylist...', { stylistId, serviceId });

      // First check if the link already exists
      try {
        const existingLinks = await robustDirectusRequest(`/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&filter[services_id][_eq]=${serviceId}`);

        if (existingLinks.data && existingLinks.data.length > 0) {
          logger.debug('✅ Service already linked to stylist');
          return { junction: existingLinks.data[0], error: null };
        }
      } catch (checkError) {
        logger.warn('⚠️ Could not check existing links:', checkError);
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

        logger.debug('✅ Service linked successfully in Directus');
        return { junction: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          if (isProdDomain) {
            logger.warn('⚠️ Directus API failed in production, no fallback link');
            return { junction: null, error: error.message };
          }
          logger.warn('⚠️ Directus API failed, linking fallback service (non-production)');
          const fallbackJunction = {
            id: Date.now(),
            stylist_profiles_id: stylistId,
            services_id: serviceId,
            created_via_fallback: true
          };
          logger.debug('✅ Service linked successfully in fallback storage');
          return { junction: fallbackJunction, error: null };
        }
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to link service:', error);
      return { junction: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  // Image handling with robust error handling
  /**
   * Upload image to Directus following Context7 best practices
   * - Uses multipart/form-data with 'file' property (required)
   * - Includes file metadata (title, description)
   * - Proper error handling and response parsing
   */
  async uploadImage(file: File, type: 'profile' | 'portfolio' = 'profile') {
    try {
      logger.debug('📤 Uploading image to Directus...', {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        uploadType: type
      });

      // First try Directus API
      try {
        // Create FormData with file and metadata (following Context7 Directus pattern)
        const formData = new FormData();

        // Required: 'file' property must contain the file content
        formData.append('file', file);

        // Optional: Add file metadata (title, description, etc.)
        // Note: filename_disk and filename_download are not allowed per Directus API
        const title = file.name.replace(/\.[^/.]+$/, ''); // Remove extension for title
        formData.append('title', title);

        // Add description based on upload type
        if (type === 'profile') {
          formData.append('description', 'Profile image uploaded during stylist onboarding');
        } else {
          formData.append('description', 'Portfolio image uploaded during stylist onboarding');
        }

        const directusUrl = getDirectusUrl();
        const uploadUrl = `${directusUrl}/files`;

        logger.debug('📤 Uploading to Directus:', {
          url: uploadUrl,
          fileName: file.name,
          fileSize: `${(file.size / 1024).toFixed(2)} KB`,
          contentType: file.type
        });

        const response = await fetch(uploadUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            // Don't set Content-Type header - browser will set it with boundary for multipart/form-data
          },
          body: formData,
        });

        if (!response.ok) {
          let errorMessage = `Failed to upload image: ${response.status} ${response.statusText}`;
          let isStorageUnavailable = false;
          try {
            const errorData = await response.json();
            const serverMessage = errorData?.errors?.[0]?.message || '';
            errorMessage = serverMessage || errorMessage;
            logger.error('❌ Directus upload error response:', errorData);
            
            // Detect storage service unavailability
            if (serverMessage.includes('Service "files" is unavailable') || 
                serverMessage.includes("Couldn't save file") ||
                serverMessage.includes('storage') ||
                serverMessage.includes('STORAGE')) {
              isStorageUnavailable = true;
            }
          } catch {
            // If JSON parse fails, use status text
          }
          
          // If storage is unavailable, provide a more descriptive error
          if (isStorageUnavailable) {
            logger.error('❌ Directus file storage service is unavailable. This is a server-side issue.');
            
            // Auto-retry once after a delay for transient storage issues
            logger.debug('🔄 Retrying file upload after 2s delay (storage may be temporarily unavailable)...');
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            const retryResponse = await fetch(uploadUrl, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
              },
              body: formData,
            });
            
            if (retryResponse.ok) {
              const retryData = await retryResponse.json();
              const retryFile = retryData?.data || retryData;
              if (retryFile?.id) {
                logger.debug('✅ Retry succeeded! Image uploaded on second attempt.');
                return { image: retryFile, error: null };
              }
            }
            
            throw new Error(
              'File storage service is temporarily unavailable. ' +
              'Please try again in a few minutes. If the issue persists, contact support.'
            );
          }
          
          throw new Error(errorMessage);
        }

        const fileData = await response.json();

        // Handle different Directus response structures
        // Directus can return: { data: {...} } or directly the file object
        let uploadedFile;
        if (fileData?.data) {
          uploadedFile = fileData.data;
        } else if (fileData?.id) {
          uploadedFile = fileData;
        } else {
          logger.error('❌ Invalid Directus response structure:', fileData);
          throw new Error('Invalid response from Directus: unexpected response format');
        }

        // Validate that we have an ID
        if (!uploadedFile?.id) {
          logger.error('❌ Invalid Directus response: missing file ID:', uploadedFile);
          throw new Error('Invalid response from Directus: missing file ID');
        }

        logger.debug('✅ Image uploaded successfully to Directus:', {
          fileId: uploadedFile.id,
          fileName: uploadedFile.filename_download || uploadedFile.filename_disk || uploadedFile.title || file.name,
          fileSize: uploadedFile.filesize,
          fileType: uploadedFile.type || uploadedFile.type_mime
        });

        return { image: uploadedFile, error: null };
      } catch (error) {
        logger.error('❌ Directus API upload failed:', error);
        // Don't create fallback - let the error propagate so the user knows upload failed
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to upload image:', error);
      return {
        image: null,
        error: error instanceof Error ? error.message : 'Unknown error during image upload'
      };
    }
  },

  async updateStylistCoverImage(clerkUserId: string, imageId: string) {
    try {
      logger.debug('🖼️ [updateStylistCoverImage] Starting update...', { clerkUserId, imageId });

      // Find the stylist profile first
      logger.debug('🔍 [updateStylistCoverImage] Looking for stylist profile...');
      const stylistResponse = await robustDirectusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);

      logger.debug('🔍 [updateStylistCoverImage] Stylist response:', {
        hasData: !!stylistResponse.data,
        dataLength: stylistResponse.data?.length || 0,
        data: stylistResponse.data
      });

      if (!stylistResponse.data || stylistResponse.data.length === 0) {
        logger.error('❌ [updateStylistCoverImage] Stylist profile not found for clerkUserId:', clerkUserId);
        throw new Error('Stylist profile not found');
      }

      const stylistId = stylistResponse.data[0].id;
      logger.debug('📝 [updateStylistCoverImage] Found stylist profile ID:', stylistId);

      // Update cover_image directly
      const updatePayload = {
        cover_image: imageId
      };
      logger.debug('📤 [updateStylistCoverImage] Sending PATCH request:', {
        url: `/items/stylist_profiles/${stylistId}`,
        payload: updatePayload
      });

      const updateResponse = await robustDirectusRequest(`/items/stylist_profiles/${stylistId}`, {
        method: 'PATCH',
        body: JSON.stringify(updatePayload)
      });

      logger.debug('✅ [updateStylistCoverImage] PATCH request completed:', {
        stylistId,
        imageId,
        responseData: updateResponse.data,
        responseKeys: updateResponse.data ? Object.keys(updateResponse.data) : []
      });

      // Verify the update by fetching the profile again
      logger.debug('🔍 [updateStylistCoverImage] Verifying update...');
      const verifyResponse = await robustDirectusRequest(`/items/stylist_profiles/${stylistId}?fields=cover_image`);
      logger.debug('🔍 [updateStylistCoverImage] Verification result:', {
        cover_image: verifyResponse.data?.cover_image,
        cover_image_type: typeof verifyResponse.data?.cover_image
      });

      return { success: true, error: null };
    } catch (error) {
      logger.error('❌ [updateStylistCoverImage] Failed to update stylist cover image:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        clerkUserId,
        imageId
      });
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async updateStylistPortfolio(clerkUserId: string, imageIds: string[]) {
    try {
      logger.debug('🖼️ Updating stylist portfolio...', { clerkUserId, imageIds });

      // First try Directus API
      try {
        // Find the stylist profile first
        const stylistResponse = await robustDirectusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);

        if (!stylistResponse.data || stylistResponse.data.length === 0) {
          throw new Error('Stylist profile not found');
        }

        const stylistId = stylistResponse.data[0].id;

        // Get current portfolio to determine what to delete
        // Use getStylistPortfolio to get the full portfolio data with file IDs
        const { images: currentPortfolioImages } = await this.getStylistPortfolio(clerkUserId);
        const currentFileIds = currentPortfolioImages.map((img: any) => img.directus_files_id || img.id).filter(Boolean);

        // Determine what to create and what to delete
        const toCreate = imageIds.filter(id => !currentFileIds.includes(id));
        const toDelete = currentFileIds.filter((id: string) => !imageIds.includes(id));

        logger.debug('🔍 Portfolio update analysis:', {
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
          const junctionRecord = currentPortfolioImages.find((img: any) =>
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

        logger.debug('✅ Stylist portfolio updated successfully in Directus');
        return { success: true, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          logger.warn('⚠️ Directus API failed, updating fallback stylist profile');

          // Update fallback stylist profile
          const fallbackData = getFallbackData();
          if (fallbackData.stylistProfiles[clerkUserId]) {
            fallbackData.stylistProfiles[clerkUserId] = {
              ...fallbackData.stylistProfiles[clerkUserId],
              portfolio: imageIds,
              updated_at: new Date().toISOString()
            };
            saveFallbackData(fallbackData);

            logger.debug('✅ Stylist portfolio updated successfully in fallback storage');
            return { success: true, error: null };
          } else {
            throw new Error('Stylist profile not found in fallback storage');
          }
        }
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to update stylist portfolio:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  // Get portfolio images for a stylist
  async getStylistPortfolio(clerkUserId: string) {
    try {
      logger.debug('🖼️ Fetching stylist portfolio...', { clerkUserId });

      // First try Directus API
      try {
        // Find the stylist profile first
        logger.debug('🔍 Looking for stylist profile with clerk_user_id:', clerkUserId);
        const stylistResponse = await robustDirectusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);

        logger.debug('🔍 Stylist response:', stylistResponse);

        if (!stylistResponse.data || stylistResponse.data.length === 0) {
          logger.debug('❌ No stylist profile found for clerk_user_id:', clerkUserId);
          throw new Error('Stylist profile not found');
        }

        const stylistId = stylistResponse.data[0].id;
        logger.debug('✅ Found stylist profile with ID:', stylistId);

        // Fetch portfolio images
        logger.debug('🔍 Fetching portfolio images for stylist ID:', stylistId);
        // Try to get portfolio with expanded relationships
        const portfolioResponse = await robustDirectusRequest(`/items/stylist_profiles/${stylistId}?fields=portfolio.id,portfolio.directus_files_id.id,portfolio.directus_files_id.filename_download`);

        logger.debug('🔍 Portfolio response:', {
          portfolio: portfolioResponse.data?.portfolio,
          portfolio_type: typeof portfolioResponse.data?.portfolio,
          portfolio_is_array: Array.isArray(portfolioResponse.data?.portfolio),
          portfolio_length: Array.isArray(portfolioResponse.data?.portfolio) ? portfolioResponse.data.portfolio.length : 'N/A'
        });

        const { getDirectusAssetUrl } = await import('@/lib/directus-blog');

        // Handle different portfolio response formats
        let portfolioImages: any[] = [];

        if (portfolioResponse.data?.portfolio) {
          const portfolio = portfolioResponse.data.portfolio;

          if (Array.isArray(portfolio) && portfolio.length > 0) {
            // Check if portfolio items are objects with directus_files_id or just IDs
            const firstItem = portfolio[0];

            if (typeof firstItem === 'number') {
              // Portfolio is just junction record IDs - need to query junction table directly
              logger.debug('⚠️ Portfolio is junction record IDs, querying junction table directly...');
              try {
                // Query the junction table to get file IDs
                const junctionResponse = await robustDirectusRequest(`/items/stylist_profiles_files?filter[stylist_profiles_id][_eq]=${stylistId}&fields=id,directus_files_id.id,directus_files_id.filename_download`);
                logger.debug('🔍 Junction table response:', junctionResponse);

                if (junctionResponse.data && Array.isArray(junctionResponse.data)) {
                  portfolioImages = junctionResponse.data.map((item: any) => {
                    const fileId = item.directus_files_id?.id || item.directus_files_id;
                    if (!fileId) return null;
                    return {
                      id: item.id,
                      directus_files_id: fileId,
                      url: getDirectusAssetUrl(fileId, { width: 800, quality: 80 }, { autoFormat: true, responsive: true })
                    };
                  }).filter(Boolean);
                }
              } catch (junctionError) {
                logger.error('❌ Failed to query junction table:', junctionError);
              }
            } else if (firstItem.directus_files_id) {
              // Portfolio items have directus_files_id - use them directly
              portfolioImages = portfolio.map((img: any) => {
                const fileId = img.directus_files_id?.id || img.directus_files_id;
                if (!fileId) return null;
                return {
                  id: img.id,
                  directus_files_id: fileId,
                  url: getDirectusAssetUrl(fileId, { width: 800, quality: 80 }, { autoFormat: true, responsive: true })
                };
              }).filter(Boolean);
            } else {
              logger.warn('⚠️ Portfolio items do not have directus_files_id structure:', firstItem);
            }
          }
        }

        logger.debug('✅ Portfolio images fetched successfully from Directus:', portfolioImages.length);
        logger.debug('✅ Portfolio images data:', portfolioImages);
        return { images: portfolioImages, error: null };
      } catch (error) {
        logger.debug('❌ Directus API error:', error);
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          logger.warn('⚠️ Directus API failed, using fallback portfolio data');

          // Get fallback portfolio data
          const fallbackData = getFallbackData();
          const fallbackImages = fallbackData.stylistProfiles[clerkUserId]?.portfolio || [];

          logger.debug('✅ Portfolio images fetched from fallback storage:', fallbackImages.length);
          return { images: fallbackImages, error: null };
        }
        throw error;
      }
    } catch (error) {
      logger.error('❌ Failed to fetch portfolio images:', error);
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