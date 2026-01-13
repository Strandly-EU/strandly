// Simple user type for stylist profiles
export interface SimpleUser {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  user_type: 'client' | 'stylist';
}

export interface StylistProfile {
  id: string;
  user_id: string;
  clerk_user_id: string;
  business_name: string;
  stylist_name: string;
  business_address: string;
  business_phone: string;
  business_email: string;
  location_address: string;
  location_latitude?: number;
  location_longitude?: number;
  location_postal_code?: string;
  location_city?: string;
  location_country?: string;
  service_postal_codes?: string[];
  service_radius_km?: number;
  stylist_profile_picture_url?: string;
  cover_image?: string;
  portfolio?: any[];
  bio?: string;
  headline?: string;
  specialties?: string[];
  skills?: string[];
  badges?: string[];
  ratings: number;
  total_reviews: number;
  years_experience?: number;
  experience_description?: string;
  is_top_rated: boolean;
  is_featured: boolean;
  is_verified: boolean;
  is_online: boolean;
  availability: {
    [key: string]: {
      open: string;
      close: string;
      closed: boolean;
    };
  };
  social_instagram?: string;
  social_facebook?: string;
  social_website?: string;
  social_whatsapp?: string;
  achievements?: string[];
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface StylistWithUser extends StylistProfile {
  user: SimpleUser;
  profile: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    phone_number?: string;
    avatar?: string;
  };
}

export interface Service {
  id: number;
  name: string;
  description: string;
  price: number;
  duration: number;
  currency: string;
  is_active: boolean;
  requires_confirmation: boolean;
  cover_image?: string;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  user_id: string;
  stylist_id: string;
  created_at: string;
  user: {
    first_name: string;
    last_name: string;
    avatar?: string;
  };
}

export interface ReviewSummary {
  average: number;
  count: number;
  distribution: {
    [key: number]: number;
  };
}

export interface Booking {
  id: string;
  user_id: string;
  stylist_id: string;
  service_id: string;
  date: string;
  time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  created_at: string;
  updated_at: string;
  service: Service;
  user: {
    first_name: string;
    last_name: string;
    avatar?: string;
  };
}




