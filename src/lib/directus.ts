export type PwaStylist = {
  id: number;
  ratings?: number;
  bio?: string;
  badges?: string[];
  cover_image?: string;
  location_address?: string;
  location_city?: string;
  location_country?: string;
  location_latitude?: string;
  location_longitude?: string;
  social_instagram?: string;
  social_tiktok?: string;
  social_facebook?: string;
  social_whatsapp?: string;
  social_website?: string;
  booking_url?: string;
  is_featured?: boolean;
  availability?: {
    monday?: { start: string; end: string } | "closed";
    tuesday?: { start: string; end: string } | "closed";
    wednesday?: { start: string; end: string } | "closed";
    thursday?: { start: string; end: string } | "closed";
    friday?: { start: string; end: string } | "closed";
    saturday?: { start: string; end: string } | "closed";
    sunday?: { start: string; end: string } | "closed";
  };
  service_group_order?: string[];
  skills?: number[];
  portfolio?: Array<string | { id?: string; directus_files_id?: string; file?: string }> | null;
  profile?: {
    first_name?: string;
    last_name?: string;
    avatar?: string;
  } | null;
};

export type PwaService = {
  id: number;
  name: string;
  description?: string;
  price?: number;
  duration?: string;
  service_category?: string;
  tags?: string[];
  is_popular?: boolean;
  display_order?: number;
  stylist_id?: number;
  cover_image?: string | null;
};

export type PwaSkill = {
  id: number;
  name?: string;
  slug?: string;
  icon?: string;
};

// Always use the Express proxy to avoid CORS issues
const DIRECTUS_URL = "https://strandly.onrender.com";
export const DIRECTUS_BASE_URL = DIRECTUS_URL;

// Debug logging
console.log("DIRECTUS_URL:", DIRECTUS_URL);
console.log("VITE_DIRECTUS_URL env:", import.meta.env.VITE_DIRECTUS_URL);
console.log("DEV mode:", import.meta.env.DEV);
// Use token for authentication if available (set VITE_DIRECTUS_TOKEN)
let DIRECTUS_TOKEN: string | undefined = (import.meta.env.VITE_DIRECTUS_TOKEN as string | undefined)?.trim() || "roMpGoZoOCwObs13v0SDx1UcjEMsIo3u";

function getAbsoluteBaseUrl(): string {
  // Always use the Express proxy to avoid CORS issues
  if (DIRECTUS_URL.startsWith("/")) {
    return window.location.origin + DIRECTUS_URL;
  }
  return DIRECTUS_URL;
}

// Note: CORS proxy services are unreliable for production use
// The proper solution is to configure CORS on the Directus server

export function toAssetUrl(fileId?: string | null): string | undefined {
  if (!fileId) return undefined;
  if (fileId.startsWith('http://') || fileId.startsWith('https://')) return fileId;
  // Always resolve asset paths against Directus base
  const base = getAbsoluteBaseUrl();
  if (fileId.startsWith('/assets')) {
    return `${base}${fileId}`;
  }
  if (fileId.startsWith('assets/')) {
    return `${base}/assets/${fileId.replace(/^assets\//, '')}`;
  }
  const cleanId = fileId.replace(/^\/+/, "");
  const url = new URL(`${base}/assets/${cleanId}`);
  if (DIRECTUS_TOKEN) url.searchParams.set('access_token', DIRECTUS_TOKEN);
  return url.toString();
}

// Fallback skill names for common skill IDs
function getFallbackSkillName(id: number): string {
  const skillMap: Record<number, string> = {
    4: 'Hair Cutting',
    5: 'Hair Coloring',
    6: 'Hair Styling',
    7: 'Hair Extensions',
    8: 'Hair Treatments',
    9: 'Hair Perms',
    10: 'Hair Straightening',
    11: 'Hair Braiding',
    24: 'Hair Highlights',
    25: 'Hair Lowlights',
    26: 'Hair Updos',
    27: 'Hair Blowouts'
  };
  return skillMap[id] || `Hair Service ${id}`;
}

// Fallback data for when Directus server is down
function getFallbackStylists(): PwaStylist[] {
  console.log("🔄 Using fallback stylist data");
  return [
    {
      id: 1,
      ratings: 4.8,
      bio: "Professional hair stylist with 10+ years of experience in Afro hair care and styling.",
      cover_image: undefined,
      location_address: "123 Main Street",
      location_city: "London",
      location_country: "United Kingdom",
      location_latitude: "51.5074",
      location_longitude: "-0.1278",
      social_instagram: "https://instagram.com/stylist1",
      social_whatsapp: "+44123456789",
      social_website: "https://stylist1.com",
      booking_url: "https://booking.stylist1.com",
      is_featured: true,
      availability: {
        monday: { start: "09:00", end: "18:00" },
        tuesday: { start: "09:00", end: "18:00" },
        wednesday: { start: "09:00", end: "18:00" },
        thursday: { start: "09:00", end: "18:00" },
        friday: { start: "09:00", end: "18:00" },
        saturday: { start: "10:00", end: "16:00" },
        sunday: "closed"
      },
      skills: [4, 5, 6],
      portfolio: [],
      profile: {
        first_name: "Sarah",
        last_name: "Johnson",
        avatar: undefined
      }
    },
    {
      id: 2,
      ratings: 4.6,
      bio: "Specialist in natural hair care and protective styling techniques.",
      cover_image: undefined,
      location_address: "456 Oak Avenue",
      location_city: "Paris",
      location_country: "France",
      location_latitude: "48.8566",
      location_longitude: "2.3522",
      social_instagram: "https://instagram.com/stylist2",
      social_whatsapp: "+33123456789",
      social_website: "https://stylist2.com",
      booking_url: "https://booking.stylist2.com",
      is_featured: false,
      availability: {
        monday: { start: "10:00", end: "19:00" },
        tuesday: { start: "10:00", end: "19:00" },
        wednesday: { start: "10:00", end: "19:00" },
        thursday: { start: "10:00", end: "19:00" },
        friday: { start: "10:00", end: "19:00" },
        saturday: { start: "09:00", end: "17:00" },
        sunday: "closed"
      },
      skills: [7, 8, 11],
      portfolio: [],
      profile: {
        first_name: "Marie",
        last_name: "Dubois",
        avatar: undefined
      }
    },
    {
      id: 3,
      ratings: 4.9,
      bio: "Expert in hair coloring and chemical treatments with focus on hair health.",
      cover_image: undefined,
      location_address: "789 Pine Street",
      location_city: "Berlin",
      location_country: "Germany",
      location_latitude: "52.5200",
      location_longitude: "13.4050",
      social_instagram: "https://instagram.com/stylist3",
      social_whatsapp: "+49123456789",
      social_website: "https://stylist3.com",
      booking_url: "https://booking.stylist3.com",
      is_featured: true,
      availability: {
        monday: { start: "08:00", end: "17:00" },
        tuesday: { start: "08:00", end: "17:00" },
        wednesday: { start: "08:00", end: "17:00" },
        thursday: { start: "08:00", end: "17:00" },
        friday: { start: "08:00", end: "17:00" },
        saturday: { start: "09:00", end: "15:00" },
        sunday: "closed"
      },
      skills: [24, 25, 9],
      portfolio: [],
      profile: {
        first_name: "Anna",
        last_name: "Schmidt",
        avatar: undefined
      }
    }
  ];
}

async function get<T>(path: string, params?: Record<string, string | number | boolean>): Promise<T> {
  const baseUrl = getAbsoluteBaseUrl();
  const suffix = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(suffix, baseUrl);
  
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  }
  if (DIRECTUS_TOKEN && !url.searchParams.has("access_token")) {
    url.searchParams.set("access_token", DIRECTUS_TOKEN);
  }
  
  console.log("Fetching from URL:", url.toString());
  
  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      mode: 'cors',
      headers: {
        Accept: "application/json",
        'Content-Type': 'application/json',
      },
    });
    
    console.log("Response status:", res.status);
    if (!res.ok) {
      const errorText = await res.text().catch(() => res.statusText);
      console.error("API Error Details:", {
        status: res.status,
        statusText: res.statusText,
        url: url.toString(),
        errorText: errorText
      });
      
      // Handle specific error cases
      if (res.status === 503) {
        throw new Error(`Directus server is unavailable (503). The server at ${baseUrl} may be down or overloaded.`);
      } else if (res.status === 403) {
        throw new Error(`Access forbidden (403). Check your API token and permissions.`);
      } else if (res.status === 404) {
        throw new Error(`Resource not found (404). The endpoint ${path} does not exist.`);
      } else {
        throw new Error(`Directus error ${res.status}: ${errorText}`);
      }
    }
    
    const json = await res.json();
    console.log("API response:", json);
    
    // Handle both array and object responses
    if (Array.isArray(json)) {
      return json as T;
    } else if (json && typeof json === 'object' && 'data' in json) {
      return (json.data ?? []) as T;
    } else {
      console.warn("Unexpected response format:", json);
      return [] as T;
    }
  } catch (error) {
    console.error("API fetch failed:", error);
    
    // Return empty array for list endpoints
    if (path.includes('/items/')) {
      return [] as T;
    }
    throw error;
  }
}

// Include all necessary fields for complete stylist data
const stylistFields = "id,ratings,bio,cover_image,is_featured,profile,location_address,location_city,location_country,location_latitude,location_longitude,social_instagram,social_tiktok,social_facebook,social_whatsapp,social_website,booking_url,availability,service_group_order,skills,portfolio";

export const directusApi = {
  fetchStylists: () => {
    console.log("🔍 Fetching all stylists...");
    return get<PwaStylist[]>("/items/stylists", {
      fields: stylistFields,
      limit: 50,
    }).then(data => {
      console.log("✅ All stylists fetched:", data);
      return data;
    }).catch(error => {
      console.error("❌ Error fetching all stylists:", error);
      console.warn("🔄 Using fallback data due to server error");
      return getFallbackStylists();
    });
  },

  fetchFeaturedStylists: () => {
    console.log("🔍 Fetching featured stylists...");
    return get<PwaStylist[]>("/items/stylists", {
      filter: JSON.stringify({ is_featured: { _eq: true } }),
      fields: stylistFields,
      sort: "-date_updated,-date_created",
      limit: 12,
    }).then(data => {
      console.log("✅ Featured stylists fetched:", data);
      return data;
    }).catch(error => {
      console.error("❌ Error fetching featured stylists:", error);
      console.warn("🔄 Using fallback featured data due to server error");
      return getFallbackStylists().filter(stylist => stylist.is_featured);
    });
  },

  fetchStylist: (id: string) =>
    get<PwaStylist[]>(`/items/stylists`, {
      filter: JSON.stringify({ id: { _eq: parseInt(id) } }),
      fields: stylistFields,
      limit: 1,
    }).then((arr) => arr[0]),

  fetchServices: async (stylistId: string) => {
    // First get the stylist to understand their skills
    const stylist = await get<PwaStylist[]>(`/items/stylists`, {
      filter: JSON.stringify({ id: { _eq: parseInt(stylistId) } }),
      fields: "skills,service_group_order",
      limit: 1,
    }).then((arr) => arr[0]);

    if (!stylist) return [];

    // Map skill IDs to service IDs based on the data structure
    const skillToServiceMap: Record<number, number[]> = {
      14: [22], // Olaplex Treatment
      15: [23, 25], // Silk Press, Silk Press & Trim
      16: [24], // Relaxer Treatment
      17: [26], // Full Head Highlights
      4: [2, 3, 4], // Braiding (Small, Medium, Large)
      5: [5], // Twists & Coils
      6: [27], // Braids & Extensions Consultation
      7: [7], // Haircut & Shape
      8: [8], // Extensions Installation
      9: [6], // Hair Treatment & Deep Conditioning
      10: [1], // Afro Hair Wash & Style
      11: [7], // Haircut & Shape
    };

    // Get service IDs for this stylist's skills
    const serviceIds = stylist.skills?.flatMap(skillId => skillToServiceMap[skillId] || []) || [];

    if (serviceIds.length === 0) {
      // Fallback: return services with display_order = 1 if no skills mapping
      return get<any[]>("/items/services", {
        filter: JSON.stringify({ 
          is_active: { _eq: true },
          display_order: { _eq: 1 }
        }),
        fields: "id,name,description,price,duration_minutes,currency,price_is_from,requires_confirmation,buffer_time_after,display_order,cover",
        sort: "display_order,price",
      });
    }

    // Fetch specific services for this stylist
    return get<any[]>("/items/services", {
      filter: JSON.stringify({ 
        is_active: { _eq: true },
        id: { _in: serviceIds }
      }),
      fields: "id,name,description,price,duration_minutes,currency,price_is_from,requires_confirmation,buffer_time_after,display_order,cover",
      sort: "display_order,price",
    });
  },

  fetchAllServices: () =>
    get<PwaService[]>("/items/services", {
      filter: JSON.stringify({ is_active: { _eq: true } }),
      fields: "id,name,description,price,duration,service_category,tags,is_popular,display_order,stylist_id,cover_image",
      sort: "display_order,name",
      limit: 200,
    }),

  fetchReviews: (stylistId: string) =>
    get<any[]>("/items/reviews", {
      filter: JSON.stringify({ stylist_id: { _eq: parseInt(stylistId) } }),
      fields: "id,rating,comment,customer_name,created_at,service_name",
      sort: "-created_at",
      limit: 20,
    }).catch((error) => {
      console.warn('Reviews fetch failed (collection may not exist):', error.message);
      return []; // Return empty array if reviews collection doesn't exist or has permission issues
    }),

  fetchSkillsByIds: (ids: number[]) =>
    ids.length === 0
      ? Promise.resolve([] as PwaSkill[])
      : get<PwaSkill[]>("/items/skills", {
          filter: JSON.stringify({ id: { _in: ids } }),
          fields: "id,name,slug,icon",
          limit: 200,
        }).catch((error) => {
          if (error.status === 403) {
            console.warn('Skills collection access denied (403) - using fallback skill names');
            // Return fallback skill data based on common skill IDs
            return ids.map(id => ({
              id,
              name: getFallbackSkillName(id),
              slug: `skill-${id}`,
              icon: '💇‍♀️'
            }));
          }
          console.warn('Skills fetch failed:', error.message);
          return []; // Return empty array for other errors
        }),

  fetchUser: (userId: string) =>
    get<any>(`/users/${userId}`, {
      fields: "id,first_name,last_name,email,avatar",
    }),

  fetchUsers: (userIds: string[]) =>
    get<any[]>("/users", {
      filter: JSON.stringify({ id: { _in: userIds } }),
      fields: "id,first_name,last_name,email,avatar",
      limit: 200,
    }),
};


