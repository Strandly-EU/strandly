export type PwaStylist = {
  id: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  profile?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    avatar?: string;
  };
  location_city?: string;
  location_address?: string;
  location_country?: string;
  location_latitude?: number;
  location_longitude?: number;
  rating?: number;
  image?: string;
  profile_image?: string;
  cover_image?: string;
  bio?: string;
  badges?: string[];
  ratings?: number;
  social_whatsapp?: string;
  booking_url?: string;
  social_website?: string;
  social_instagram?: string;
  social_facebook?: string;
  availability?: {
    [key: string]: { start: string; end: string; } | 'closed';
  };
  portfolio?: Array<{
    id: number;
    stylists_id: number;
    directus_files_id: string;
  }>;
  skills?: Array<{
    id: number;
    stylists_id: number;
    services_id: {
      name: string;
      description: string;
      price: string;
    };
  }>;
  clerk_user_id?: string;
  email?: string;
  role?: string;
  is_featured?: boolean;
};

// Use production backend for both dev and prod environments
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || "https://strandly.onrender.com";

let DIRECTUS_TOKEN: string | undefined = import.meta.env.VITE_DIRECTUS_TOKEN as string | undefined;
// Fallbacks for local/dev use without rebuilding
try {
  if (!DIRECTUS_TOKEN && typeof window !== 'undefined') {
    DIRECTUS_TOKEN = (window as any).__DIRECTUS_TOKEN__ || localStorage.getItem('DIRECTUS_TOKEN') || undefined;
  }
} catch (_) {
  // ignore storage access errors
}

function getApiBasePath() {
  if (import.meta.env.DEV) {
    return '/api';
  }
  // VERCEL is a default env var on Vercel
  if (import.meta.env.VERCEL) {
    return '/api/proxy';
  }
  return DIRECTUS_URL;
}

async function get<T>(path: string, params?: Record<string, string | number | boolean>) {
  const basePath = getApiBasePath();
  const isProxy = basePath.startsWith('/api');

  const url = new URL(isProxy ? `${basePath}${path}` : path, isProxy ? window.location.origin : basePath);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }
  // Don't use token for public requests to avoid permission conflicts
  const publicCollections = ["stylists", "services", "users", "profiles", "reviews", "stylists_services"];
  const isPublicRequest = publicCollections.some(collection => path.includes(collection));
  
  if (DIRECTUS_TOKEN && !url.searchParams.has("access_token") && !isPublicRequest) {
    url.searchParams.set("access_token", DIRECTUS_TOKEN);
  }
  const res = await fetch(url.toString(), {
    method: 'GET',
    mode: isProxy ? 'same-origin' : 'cors',
    headers: {
      Accept: "application/json",
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`Directus error ${res.status}: ${res.statusText}`);
  }
  const json = await res.json();
  return (json.data ?? []) as T;
}

export const directusApi = {
  fetchStylists: () =>
    // Use only limit as per working endpoint
    get<PwaStylist[]>("/items/stylists", {
      limit: 50,
      fields: "id,location_city,location_address,location_country,location_latitude,location_longitude,ratings,cover_image,bio,badges,skills,is_featured,portfolio,portfolio.*,availability,social_whatsapp,social_instagram,social_facebook,social_website,booking_url,clerk_user_id,email,role,profile,profile.first_name,profile.last_name,profile.email,profile.avatar",
    }),

  fetchStylist: (id: string) =>
    get<PwaStylist[]>(`/items/stylists`, {
      filter: JSON.stringify({ id: { _eq: id } }),
      fields: "id,location_city,location_address,location_country,location_latitude,location_longitude,ratings,cover_image,bio,badges,skills,is_featured,portfolio,portfolio.*,availability,social_whatsapp,social_instagram,social_facebook,social_website,booking_url,clerk_user_id,email,role,profile,profile.first_name,profile.last_name,profile.email,profile.avatar",
      limit: 1,
    }).then((arr) => arr[0]),

  fetchServices: (stylistId: string) =>
    get<any[]>("/items/services", {
      filter: JSON.stringify({ stylist_id: { _eq: stylistId }, is_active: { _eq: true } }),
      fields: "id,name,description,price,duration,service_category,tags,is_popular,display_order",
      sort: "display_order,price",
    }),

  fetchReviews: async (stylistId: string) => {
    try {
      return await get<any[]>("/items/reviews", {
        filter: JSON.stringify({ stylist_id: { _eq: stylistId } }),
        fields: "id,rating,comment,customer_name,created_at,service_name,is_featured",
        sort: "-created_at",
        limit: 20,
      });
    } catch (error) {
      console.warn("Reviews collection not available or accessible:", error);
      // Return empty array if reviews collection doesn't exist or user lacks permission
      return [];
    }
  },


  fetchFeaturedStylists: () =>
    get<PwaStylist[]>("/items/stylists", {
      filter: JSON.stringify({ is_featured: { _eq: true } }),
      limit: 10,
      fields: "id,location_city,location_address,location_country,location_latitude,location_longitude,ratings,cover_image,bio,badges,skills,is_featured,portfolio,portfolio.*,availability,social_whatsapp,social_instagram,social_facebook,social_website,booking_url,clerk_user_id,email,role,profile,profile.first_name,profile.last_name,profile.email,profile.avatar",
    }),

  fetchSkillsByIds: (skillIds: number[]) =>
    get<any[]>("/items/services", {
      filter: JSON.stringify({ id: { _in: skillIds } }),
      fields: "id,name,description,price",
    }),

  fetchAllServices: () =>
    get<any[]>("/items/services", {
      filter: JSON.stringify({ is_active: { _eq: true } }),
      fields: "id,name,description,price,duration,service_category,tags,is_popular,display_order",
      sort: "display_order,price",
    }),

  fetchStylistServices: (stylistId: string) =>
    get<any[]>("/items/skills", {
      filter: JSON.stringify({ stylists_id: { _eq: stylistId } }),
      fields: "services_id,services_id.name,services_id.description,services_id.price",
    }),
};

export type PwaSkill = {
  id: number;
  name: string;
  description?: string;
};

export type Service = {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration: number;
  service_category?: string;
  tags?: string[];
  is_popular?: boolean;
  display_order?: number;
  price_is_from?: boolean;
  requires_confirmation?: boolean;
  buffer_time_after?: number;
  duration_minutes?: number;
};
