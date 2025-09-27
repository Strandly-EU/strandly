export type PwaStylist = {
  id: string;
  name?: string;
  profile?: {
    first_name?: string;
    last_name?: string;
    avatar?: string;
  };
  location_city?: string;
  location_address?: string;
  location_country?: string;
  rating?: number;
  image?: string;
  profile_image?: string;
  cover_image?: string;
  bio?: string;
  badges?: string[];
  ratings?: number;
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
};

// Use production backend for both dev and prod environments
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || "https://strandly.onrender.com";

// Debug logging
console.log("DIRECTUS_URL:", DIRECTUS_URL);
console.log("VITE_DIRECTUS_URL env:", import.meta.env.VITE_DIRECTUS_URL);
console.log("DEV mode:", import.meta.env.DEV);
let DIRECTUS_TOKEN: string | undefined = import.meta.env.VITE_DIRECTUS_TOKEN as string | undefined;
// Fallbacks for local/dev use without rebuilding
try {
  if (!DIRECTUS_TOKEN && typeof window !== 'undefined') {
    DIRECTUS_TOKEN = (window as any).__DIRECTUS_TOKEN__ || localStorage.getItem('DIRECTUS_TOKEN') || undefined;
  }
} catch (_) {
  // ignore storage access errors
}

async function get<T>(path: string, params?: Record<string, string | number | boolean>) {
  const base = DIRECTUS_URL.startsWith("http") ? DIRECTUS_URL : `${window.location.origin}${DIRECTUS_URL}`;
  const url = new URL(path, base);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  }
  // Prefer query param (works with most Directus setups) and optionally header
  if (DIRECTUS_TOKEN && !url.searchParams.has("access_token")) {
    url.searchParams.set("access_token", DIRECTUS_TOKEN);
  }
  const res = await fetch(url.toString(), {
    method: 'GET',
    mode: 'cors',
    headers: {
      Accept: "application/json",
      'Content-Type': 'application/json',
      // Some Directus deployments reject Authorization for Public; keep it off by default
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
      fields: "id,profile.first_name,profile.last_name,profile.avatar,location_city,location_address,location_country,ratings,cover_image,bio,badges,skills,is_featured,portfolio,portfolio.*",
    }),

  fetchStylist: (id: string) =>
    get<PwaStylist[]>(`/items/stylists`, {
      filter: JSON.stringify({ id: { _eq: id } }),
      fields: "id,profile.first_name,profile.last_name,profile.avatar,location_city,location_address,location_country,ratings,cover_image,bio,badges,skills,is_featured,portfolio,portfolio.*",
      limit: 1,
    }).then((arr) => arr[0]),

  fetchServices: (stylistId: string) =>
    get<any[]>("/items/services", {
      filter: JSON.stringify({ stylist_id: { _eq: stylistId }, is_active: { _eq: true } }),
      fields: "id,name,description,price,duration,service_category,tags,is_popular,display_order",
      sort: "display_order,price",
    }),

  fetchReviews: (stylistId: string) =>
    get<any[]>("/items/reviews", {
      filter: JSON.stringify({ stylist_id: { _eq: stylistId }, is_verified: { _eq: true } }),
      fields: "id,rating,comment,customer_name,created_at,service_name,is_featured",
      sort: "-created_at",
      limit: 20,
    }),


  fetchFeaturedStylists: () =>
    get<PwaStylist[]>("/items/stylists", {
      filter: JSON.stringify({ is_featured: { _eq: true } }),
      limit: 10,
      fields: "id,profile.first_name,profile.last_name,profile.avatar,location_city,location_address,location_country,ratings,cover_image,bio,badges,skills,is_featured,portfolio,portfolio.*",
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
};
