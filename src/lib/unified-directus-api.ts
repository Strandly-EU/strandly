// Unified Directus API client using the new consolidated data model
import { createDirectus, rest, authentication, staticToken } from '@directus/sdk';

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN;

// Create Directus client
const client = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(authentication());

if (DIRECTUS_TOKEN) {
  client.setToken(DIRECTUS_TOKEN);
}

// Unified API types
export interface UnifiedUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  bio?: string;
  profile_picture?: string;
  user_type: 'client' | 'stylist' | 'admin';
  is_verified: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  user_id: string;
  profile_type: 'client' | 'stylist';
  bio?: string;
  phone_number?: string;
  location_address?: string;
  location_city?: string;
  location_country?: string;
  location_latitude?: number;
  location_longitude?: number;
  social_instagram?: string;
  social_facebook?: string;
  social_whatsapp?: string;
  social_website?: string;
  profile_picture?: string;
  cover_image?: string;
  is_featured: boolean;
  status: 'active' | 'inactive' | 'suspended';
  created_at: string;
  updated_at: string;
}

export interface StylistProfile {
  id: string;
  user_id: string;
  profile_id: string;
  ratings: number;
  availability?: {
    [key: string]: { start: string; end: string; } | 'closed';
  };
  badges?: string[];
  service_group_order?: string[];
  booking_url?: string;
  head_line?: string;
  created_at: string;
  updated_at: string;
}

export interface StylistService {
  id: string;
  stylist_id: string;
  service_name: string;
  description?: string;
  price: number;
  currency: string;
  duration_minutes?: number;
  is_active: boolean;
  requires_confirmation: boolean;
  buffer_time_after: number;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface StylistPortfolio {
  id: string;
  stylist_id: string;
  image_id: string;
  title?: string;
  description?: string;
  display_order: number;
  is_featured: boolean;
  created_at: string;
}

export interface UserBooking {
  id: string;
  client_id: string;
  stylist_id: string;
  appointment_date: string;
  duration_minutes: number;
  total_amount: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_intent_id?: string;
  cancellation_reason?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface UserReview {
  id: string;
  client_id: string;
  stylist_id: string;
  booking_id?: string;
  rating: number;
  title?: string;
  comment?: string;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

// Unified API methods
export const unifiedDirectusApi = {
  // User management
  async getUsers(): Promise<UnifiedUser[]> {
    const response = await client.request(
      client.query('directus_users', {
        fields: [
          'id',
          'email',
          'first_name',
          'last_name',
          'phone_number',
          'bio',
          'profile_picture',
          'user_type',
          'is_verified',
          'last_login',
          'created_at',
          'updated_at'
        ],
        filter: {
          status: { _eq: 'active' }
        }
      })
    );
    return response.data;
  },

  async getUser(id: string): Promise<UnifiedUser> {
    const response = await client.request(
      client.query('directus_users', {
        fields: [
          'id',
          'email',
          'first_name',
          'last_name',
          'phone_number',
          'bio',
          'profile_picture',
          'user_type',
          'is_verified',
          'last_login',
          'created_at',
          'updated_at'
        ],
        filter: {
          id: { _eq: id }
        }
      })
    );
    return response.data[0];
  },

  // Profile management
  async getUserProfiles(): Promise<UserProfile[]> {
    const response = await client.request(
      client.query('user_profiles', {
        fields: [
          'id',
          'user_id',
          'profile_type',
          'bio',
          'phone_number',
          'location_address',
          'location_city',
          'location_country',
          'location_latitude',
          'location_longitude',
          'social_instagram',
          'social_facebook',
          'social_whatsapp',
          'social_website',
          'profile_picture',
          'cover_image',
          'is_featured',
          'status',
          'created_at',
          'updated_at'
        ],
        filter: {
          status: { _eq: 'active' }
        }
      })
    );
    return response.data;
  },

  async getStylistProfiles(): Promise<(StylistProfile & { user_profile: UserProfile })[]> {
    const response = await client.request(
      client.query('stylist_profiles', {
        fields: [
          'id',
          'user_id',
          'profile_id',
          'ratings',
          'availability',
          'badges',
          'service_group_order',
          'booking_url',
          'head_line',
          'created_at',
          'updated_at',
          'user_profile.*'
        ],
        filter: {
          user_profile: {
            status: { _eq: 'active' }
          }
        }
      })
    );
    return response.data;
  },

  // Services management
  async getStylistServices(stylistId: string): Promise<StylistService[]> {
    const response = await client.request(
      client.query('stylist_services', {
        fields: [
          'id',
          'stylist_id',
          'service_name',
          'description',
          'price',
          'currency',
          'duration_minutes',
          'is_active',
          'requires_confirmation',
          'buffer_time_after',
          'display_order',
          'created_at',
          'updated_at'
        ],
        filter: {
          stylist_id: { _eq: stylistId },
          is_active: { _eq: true }
        },
        sort: ['display_order']
      })
    );
    return response.data;
  },

  // Portfolio management
  async getStylistPortfolio(stylistId: string): Promise<StylistPortfolio[]> {
    const response = await client.request(
      client.query('stylist_portfolio', {
        fields: [
          'id',
          'stylist_id',
          'image_id',
          'title',
          'description',
          'display_order',
          'is_featured',
          'created_at'
        ],
        filter: {
          stylist_id: { _eq: stylistId }
        },
        sort: ['display_order']
      })
    );
    return response.data;
  },

  // Bookings management
  async getUserBookings(userId: string): Promise<UserBooking[]> {
    const response = await client.request(
      client.query('user_bookings', {
        fields: [
          'id',
          'client_id',
          'stylist_id',
          'appointment_date',
          'duration_minutes',
          'total_amount',
          'currency',
          'status',
          'payment_status',
          'payment_intent_id',
          'cancellation_reason',
          'notes',
          'created_at',
          'updated_at'
        ],
        filter: {
          client_id: { _eq: userId }
        },
        sort: ['-appointment_date']
      })
    );
    return response.data;
  },

  async getStylistBookings(stylistId: string): Promise<UserBooking[]> {
    const response = await client.request(
      client.query('user_bookings', {
        fields: [
          'id',
          'client_id',
          'stylist_id',
          'appointment_date',
          'duration_minutes',
          'total_amount',
          'currency',
          'status',
          'payment_status',
          'payment_intent_id',
          'cancellation_reason',
          'notes',
          'created_at',
          'updated_at'
        ],
        filter: {
          stylist_id: { _eq: stylistId }
        },
        sort: ['-appointment_date']
      })
    );
    return response.data;
  },

  // Reviews management
  async getStylistReviews(stylistId: string): Promise<UserReview[]> {
    const response = await client.request(
      client.query('user_reviews', {
        fields: [
          'id',
          'client_id',
          'stylist_id',
          'booking_id',
          'rating',
          'title',
          'comment',
          'is_verified',
          'created_at',
          'updated_at'
        ],
        filter: {
          stylist_id: { _eq: stylistId }
        },
        sort: ['-created_at']
      })
    );
    return response.data;
  },

  // Search and filtering
  async searchStylists(filters: {
    location?: string;
    services?: string[];
    rating?: number;
    priceRange?: { min: number; max: number };
    limit?: number;
    offset?: number;
  }): Promise<(StylistProfile & { user_profile: UserProfile; services: StylistService[] })[]> {
    let query = client.query('stylist_profiles', {
      fields: [
        'id',
        'user_id',
        'profile_id',
        'ratings',
        'availability',
        'badges',
        'service_group_order',
        'booking_url',
        'head_line',
        'created_at',
        'updated_at',
        'user_profile.*',
        'services.*'
      ],
      filter: {
        user_profile: {
          status: { _eq: 'active' }
        }
      },
      limit: filters.limit || 50,
      offset: filters.offset || 0
    });

    // Apply filters
    if (filters.location) {
      query.filter.user_profile.location_city = { _icontains: filters.location };
    }

    if (filters.rating) {
      query.filter.ratings = { _gte: filters.rating };
    }

    const response = await client.request(query);
    return response.data;
  }
};

export default unifiedDirectusApi;
