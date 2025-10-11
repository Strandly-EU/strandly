import { createDirectus, rest, createItem, readItems, updateItem, deleteItem, staticToken } from '@directus/sdk';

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
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || '/api';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('❌ Missing required environment variables:', {
    DIRECTUS_URL: !!DIRECTUS_URL,
    DIRECTUS_TOKEN: !!DIRECTUS_TOKEN
  });
  throw new Error('Missing required environment variables');
}

// Initialize Directus client with auth token
const directus = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

export const simpleDirectusApi = {
  async readItems(collection: string, query: { filter: object }): Promise<any[]> {
    try {
      const response = await directus.request(readItems(collection, query));
      return response || [];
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
      const response = await directus.request(createItem('user_profiles', userData));
      console.log('✅ User profile created:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to create user profile:', error);
      throw error;
    }
  },

  // Overloaded function for stylist-specific creation
  async createUserProfile(userData: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    user_type: 'stylist';
    status: string;
  }): Promise<any> {
    try {
      console.log('🔄 Creating stylist user profile:', userData);
      const response = await directus.request(createItem('user_profiles', {
        ...userData,
        phone_number: '', // Default empty phone for stylist
      }));
      console.log('✅ Stylist user profile created:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to create stylist user profile:', error);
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
      const response = await directus.request(createItem('stylist_profiles', stylistData));
      console.log('✅ Stylist profile created:', response);
      return response;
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
      const response = await directus.request(createItem('client_profiles', clientData));
      console.log('✅ Client profile created:', response);
      return response;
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
      await directus.request(updateItem('stylist_profiles', stylistId, {
        cover_image: fileData.data.id
      }));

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
      await directus.request(updateItem('stylist_profiles', stylistId, {
        portfolio: uploadedFiles
      }));

      return uploadedFiles;
    } catch (error) {
      console.error('❌ Failed to upload portfolio images:', error);
      throw error;
    }
  },

  async getStylists(): Promise<StylistWithProfileData[]> {
    try {
      console.log('🔍 Fetching stylists...');
      const response = await directus.request(readItems('stylist_profiles', {
        fields: ['*', 'user_id.*']
      }));
      const stylists = response || [];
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

      const response = await directus.request(readItems('stylist_profiles', {
        filter: { id: { _eq: stylistId } },
        fields: ['*', 'user_id.*', 'cover_image.*', 'portfolio.*']
      }));

      const stylistProfile = response[0];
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

  async getFeaturedStylists(limit: number = 6): Promise<StylistWithProfileData[]> {
    try {
      console.log('⭐ Fetching featured stylists...');

      // First try to get stylists with high ratings or is_featured
      let response = await directus.request(readItems('stylist_profiles', {
        filter: { ratings: { _gte: 4 } },
        limit
      }));
      let stylists = response || [];

      // If no high-rated stylists, get any stylists as fallback
      if (stylists.length === 0) {
        console.log('📭 No high-rated stylists found, fetching any stylists...');
        response = await directus.request(readItems('stylist_profiles', {
          limit,
          sort: ['-date_created']
        }));
        stylists = response || [];
      }

      if (stylists.length === 0) {
        console.log('📭 No stylists found in database');
        return [];
      }

      const featuredStylists: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          const userResponse = await directus.request(readItems('user_profiles', {
            filter: { clerk_user_id: { _eq: stylist.clerk_user_id } }
          }));
          const users = userResponse || [];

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

      const filter: any = {};
      
      if (filters.query) {
        filter._or = [
          { business_name: { _icontains: filters.query } },
          { stylist_name: { _icontains: filters.query } },
          { bio: { _icontains: filters.query } }
        ];
      }

      if (filters.location) {
        filter.business_address = { _icontains: filters.location };
      }

      if (filters.priceRange) {
        filter.ratings = {
          _gte: filters.priceRange[0],
          _lte: filters.priceRange[1]
        };
      }

      const limit = filters.limit || 20;
      const response = await directus.request(readItems('stylist_profiles', {
        filter,
        limit
      }));
      const stylists = response || [];

      if (stylists.length === 0) {
        console.log('📭 No search results found in database');
        return [];
      }

      const searchResults: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          const userResponse = await directus.request(readItems('user_profiles', {
            filter: { clerk_user_id: { _eq: stylist.clerk_user_id } }
          }));
          const users = userResponse || [];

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

  async getReviewsForStylist(stylistId: string): Promise<any[]> {
    try {
      console.log('📝 Fetching reviews for stylist...', { stylistId });
      const response = await directus.request(readItems('reviews', {
        filter: { stylist: { _eq: stylistId } }
      }));
      console.log('✅ Fetched reviews:', response.length);
      return response || [];
    } catch (error) {
      console.error('❌ Failed to fetch reviews:', error);
      return [];
    }
  },

  async getServices(stylistId: number): Promise<SimpleService[]> {
    try {
      console.log('🔍 Fetching services for stylist...', { stylistId });
      const response = await directus.request(readItems('stylist_profiles', {
        filter: { id: { _eq: stylistId } },
        fields: ['services.services_id.*']
      }));
      const services = response[0]?.services?.map((s: any) => s.services_id) || [];
      console.log('✅ Fetched services:', services.length);
      return services;
    } catch (error) {
      console.error('❌ Failed to fetch services:', error);
      return [];
    }
  },

  async createService(serviceData: Omit<SimpleService, 'id'>): Promise<any> {
    try {
      console.log('🔧 Creating service...', { name: serviceData.name });
      const response = await directus.request(createItem('services', serviceData));
      console.log('✅ Service created:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to create service:', error);
      return null;
    }
  },

  async deleteService(serviceId: number): Promise<void> {
    try {
      console.log('🗑️ Deleting service...', { serviceId });
      await directus.request(deleteItem('services', serviceId));
      console.log('✅ Service deleted');
    } catch (error) {
      console.error('❌ Failed to delete service:', error);
    }
  },

  async updateService(serviceId: number, serviceData: Partial<SimpleService>): Promise<any> {
    try {
      console.log('🔧 Updating service...', { serviceId });
      const response = await directus.request(updateItem('services', serviceId, serviceData));
      console.log('✅ Service updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to update service:', error);
      return null;
    }
  },

  async linkServiceToStylist(stylistId: number, serviceId: number): Promise<any> {
    try {
      console.log('🔗 Linking service to stylist...', { stylistId, serviceId });
      const response = await directus.request(createItem('stylist_profiles_services', {
        stylist_profiles_id: stylistId,
        services_id: serviceId
      }));
      console.log('✅ Service linked to stylist:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to link service to stylist:', error);
      return null;
    }
  },

  async unlinkServiceFromStylist(junctionId: number): Promise<void> {
    try {
      console.log('🔓 Unlinking service from stylist...', { junctionId });
      await directus.request(deleteItem('stylist_profiles_services', junctionId));
      console.log('✅ Service unlinked from stylist');
    } catch (error) {
      console.error('❌ Failed to unlink service from stylist:', error);
    }
  },

  async getStylistServiceJunctions(stylistId: number): Promise<any[]> {
    try {
      console.log('🔍 Fetching stylist service junctions...', { stylistId });
      const response = await directus.request(readItems('stylist_profiles_services', {
        filter: { stylist_profiles_id: { _eq: stylistId } }
      }));
      console.log('✅ Fetched service junctions:', response.length);
      return response || [];
    } catch (error) {
      console.error('❌ Failed to fetch service junctions:', error);
      return [];
    }
  },

  async getStylistBookings(stylistId: number): Promise<any[]> {
    try {
      console.log('📅 Fetching bookings for stylist...', { stylistId });
      const response = await directus.request(readItems('bookings', {
        filter: { stylist_id: { _eq: stylistId } },
        fields: ['*', 'client_id.*', 'service_id.*'],
        sort: ['-date_created']
      }));
      console.log('✅ Fetched bookings:', response.length);
      return response || [];
    } catch (error) {
      console.error('❌ Failed to fetch bookings:', error);
      return [];
    }
  },

  async updateBookingStatus(bookingId: string, status: string): Promise<any> {
    try {
      console.log('🔄 Updating booking status...', { bookingId, status });
      const response = await directus.request(updateItem('bookings', bookingId, { status }));
      console.log('✅ Booking status updated');
      return response;
    } catch (error) {
      console.error('❌ Failed to update booking status:', error);
      throw error;
    }
  },

  async getStylistReviews(stylistId: number): Promise<any[]> {
    try {
      console.log('⭐ Fetching reviews for stylist...', { stylistId });
      const response = await directus.request(readItems('reviews', {
        filter: { stylist_id: { _eq: stylistId } },
        fields: ['*', 'client_id.*', 'booking_id.*'],
        sort: ['-date_created']
      }));
      console.log('✅ Fetched reviews:', response.length);
      return response || [];
    } catch (error) {
      console.error('❌ Failed to fetch reviews:', error);
      return [];
    }
  },

  async addReviewResponse(reviewId: string, response: string): Promise<any> {
    try {
      console.log('💬 Adding review response...', { reviewId });
      const result = await directus.request(updateItem('reviews', reviewId, {
        stylist_response: response,
        response_date: new Date().toISOString()
      }));
      console.log('✅ Review response added');
      return result;
    } catch (error) {
      console.error('❌ Failed to add review response:', error);
      throw error;
    }
  },

  async flagReview(reviewId: string): Promise<any> {
    try {
      console.log('🚩 Flagging review...', { reviewId });
      const result = await directus.request(updateItem('reviews', reviewId, {
        status: 'flagged',
        flagged_date: new Date().toISOString()
      }));
      console.log('✅ Review flagged');
      return result;
    } catch (error) {
      console.error('❌ Failed to flag review:', error);
      throw error;
    }
  },

  async updateStylistProfile(stylistId: number, profileData: any): Promise<any> {
    try {
      console.log('👤 Updating stylist profile...', { stylistId, profileData });
      const result = await directus.request(updateItem('stylist_profiles', stylistId, profileData));
      console.log('✅ Stylist profile updated');
      return result;
    } catch (error) {
      console.error('❌ Failed to update stylist profile:', error);
      throw error;
    }
  },

  async updateUserProfile(profileId: string, profileData: any): Promise<any> {
    try {
      console.log('👤 Updating user profile...', { profileId, profileData });
      const result = await directus.request(updateItem('profiles', profileId, profileData));
      console.log('✅ User profile updated');
      return result;
    } catch (error) {
      console.error('❌ Failed to update user profile:', error);
      throw error;
    }
  },

  async getPortfolioImages(stylistId: string): Promise<SimplePortfolioImage[]> {
    try {
      console.log('🖼️ Fetching portfolio images for stylist...', { stylistId });
      const response = await directus.request(readItems('stylist_profiles', {
        filter: { id: { _eq: stylistId } },
        fields: ['portfolio.*', 'portfolio.directus_files_id.id']
      }));
      const images = response[0].portfolio.map((img: any) => ({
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

      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        portfolio: {
          create: [
            {
              directus_files_id: fileData.data.id
            }
          ],
          update: [],
          delete: []
        }
      }));

      console.log('✅ Image uploaded and linked to stylist profile');
      return response;
    } catch (error) {
      console.error('❌ Failed to upload portfolio image:', error);
      return null;
    }
  },

  async unlinkPortfolioImage(stylistId: string, portfolioImageId: number): Promise<void> {
    try {
      console.log('🗑️ Unlinking portfolio image...', { stylistId, portfolioImageId });
      await directus.request(updateItem('stylist_profiles', stylistId, {
        portfolio: {
          delete: [portfolioImageId]
        }
      }));
      console.log('✅ Portfolio image unlinked');
    } catch (error) {
      console.error('❌ Failed to unlink portfolio image:', error);
    }
  },

  async updateBusinessHours(stylistId: string, businessHours: SimpleBusinessHours): Promise<any> {
    try {
      console.log('🏢 Updating business hours for stylist...', { stylistId });
      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        availability: businessHours
      }));
      console.log('✅ Business hours updated');
      return response;
    } catch (error) {
      console.error('❌ Failed to update business hours:', error);
      return null;
    }
  },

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

      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        cover_image: fileData.data.id
      }));

      console.log('✅ Cover image uploaded and linked to stylist profile');
      return response;
    } catch (error) {
      console.error('❌ Failed to upload cover image:', error);
      return null;
    }
  },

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
      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        portfolio: {
          create: uploadedFiles,
          update: [],
          delete: []
        }
      }));

      console.log('✅ Multiple portfolio images uploaded and linked to stylist profile');
      return response;
    } catch (error) {
      console.error('❌ Failed to upload multiple portfolio images:', error);
      return null;
    }
  },

  // Create or get client profile
  async createOrGetClientProfile(clientData: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    user_type: 'client';
    status: string;
  }) {
    try {
      console.log('🔍 Creating or getting client profile:', clientData.id);
      
      // First try to get existing user
      const existingUsers = await directus.request(readItems('user_profiles', {
        filter: { clerk_user_id: { _eq: clientData.id } },
        limit: 1
      }));

      if (existingUsers.length > 0) {
        console.log('✅ Found existing client profile');
        return existingUsers[0];
      }

      // Create new user profile
      const userProfile = await directus.request(createItem('user_profiles', {
        clerk_user_id: clientData.id,
        email: clientData.email,
        first_name: clientData.first_name,
        last_name: clientData.last_name,
        user_type: clientData.user_type,
        status: clientData.status,
      }));

      console.log('✅ Created new client profile');
      return userProfile;
    } catch (error) {
      console.error('❌ Failed to create/get client profile:', error);
      return null;
    }
  },

  // Create user profile (for stylists)
  async createUserProfile(userData: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    user_type: 'stylist';
    status: string;
  }) {
    try {
      console.log('🔍 Creating user profile:', userData.id);
      
      // First try to get existing user
      const existingUsers = await directus.request(readItems('user_profiles', {
        filter: { clerk_user_id: { _eq: userData.id } },
        limit: 1
      }));

      if (existingUsers.length > 0) {
        console.log('✅ Found existing user profile');
        return existingUsers[0];
      }

      // Create new user profile
      const userProfile = await directus.request(createItem('user_profiles', {
        clerk_user_id: userData.id,
        email: userData.email,
        first_name: userData.first_name,
        last_name: userData.last_name,
        user_type: userData.user_type,
        status: userData.status,
      }));

      console.log('✅ Created new user profile');
      return userProfile;
    } catch (error) {
      console.error('❌ Failed to create user profile:', error);
      return null;
    }
  },

  async updateStylistLocation(stylistId: string, location: any): Promise<any> {
    try {
      console.log('🔄 Updating stylist location:', stylistId);
      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        location_latitude: location.latitude,
        location_longitude: location.longitude,
        business_address: location.address
      }));
      console.log('✅ Stylist location updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to update stylist location:', error);
      throw error;
    }
  }
};