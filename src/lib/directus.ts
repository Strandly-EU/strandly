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

// Use the new Directus API endpoint - FORCE this URL regardless of env vars
const DIRECTUS_URL = "https://kopilot.sliplane.app";
export const DIRECTUS_BASE_URL = DIRECTUS_URL;

// Debug logging
console.log("DIRECTUS_URL:", DIRECTUS_URL);
console.log("VITE_DIRECTUS_URL env:", import.meta.env.VITE_DIRECTUS_URL);
console.log("DEV mode:", import.meta.env.DEV);
// Use token for authentication if available (set VITE_DIRECTUS_TOKEN)
let DIRECTUS_TOKEN: string | undefined = (import.meta.env.VITE_DIRECTUS_TOKEN as string | undefined)?.trim() || "roMpGoZoOCwObs13v0SDx1UcjEMsIo3u";

function getAbsoluteBaseUrl(): string {
  // Use proxy in development to avoid CORS issues
  if (import.meta.env.DEV) {
    return "/api";
  }
  // For production, use serverless function proxy on Vercel
  if (typeof window !== 'undefined' && (
    window.location.hostname.includes('vercel.app') || 
    window.location.hostname === 'strandly.app' ||
    window.location.hostname === 'www.strandly.app'
  )) {
    return "/api/proxy";
  }
  // Fallback to direct URL (will have CORS issues on static hosting)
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

async function get<T>(path: string, params?: Record<string, string | number | boolean>): Promise<T> {
  const baseUrl = getAbsoluteBaseUrl();
  let url: URL;
  
  if (baseUrl === "/api/proxy") {
    // For the serverless function proxy, we need to pass the path as a query parameter
    const proxyUrl = new URL("/api/proxy", window.location.origin);
    proxyUrl.searchParams.set("path", path);
    if (params) {
      Object.entries(params).forEach(([k, v]) => proxyUrl.searchParams.set(k, String(v)));
    }
    url = proxyUrl;
  } else {
    // For direct API calls (development proxy or direct)
    const suffix = path.startsWith('/') ? path : `/${path}`;
    url = new URL(suffix, baseUrl);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
    }
    if (DIRECTUS_TOKEN && !url.searchParams.has("access_token")) {
      url.searchParams.set("access_token", DIRECTUS_TOKEN);
    }
  }
  
  console.log("Fetching from URL:", url.toString());
  
  try {
    const fetchOptions: RequestInit = {
      method: 'GET',
      mode: 'cors',
      headers: {
        Accept: "application/json",
        'Content-Type': 'application/json',
        // Only add Authorization header for direct API calls, not for proxy
        ...(baseUrl !== "/api/proxy" && DIRECTUS_TOKEN ? { Authorization: `Bearer ${DIRECTUS_TOKEN}` } : {}),
      },
    };

    // Handle credentials based on the base URL
    if (baseUrl === "/api/proxy" || baseUrl === "/api") {
      fetchOptions.credentials = 'same-origin';
    } else {
      fetchOptions.credentials = 'omit';
    }

    const res = await fetch(url.toString(), fetchOptions);
    console.log("Response status:", res.status);
    if (!res.ok) {
      const errorText = await res.text().catch(() => res.statusText);
      console.error("API Error Details:", {
        status: res.status,
        statusText: res.statusText,
        url: url.toString(),
        errorText: errorText
      });
      throw new Error(`Directus error ${res.status}: ${errorText}`);
    }
    
    // Get response text first to handle potential parsing issues
    const responseText = await res.text();
    console.log("Raw response:", responseText);
    
    let json;
    try {
      json = JSON.parse(responseText);
    } catch (parseError) {
      console.error("JSON parse error:", parseError);
      console.error("Response text:", responseText);
      throw new Error(`Invalid JSON response: ${parseError.message}`);
    }
    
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
    
    // If it's a CORS error in production, provide helpful information
    if (!import.meta.env.DEV && error instanceof TypeError && 
        (error.message.includes('CORS') || error.message.includes('Failed to fetch') || error.message.includes('Load failed'))) {
      console.warn("CORS error detected in production.");
      console.warn("This is likely because the Directus server doesn't allow CORS from this domain.");
      console.warn("To fix this, the Directus server needs to be configured with:");
      console.warn("CORS_ENABLED=true");
      console.warn("CORS_ORIGIN=https://strandly.sliplane.app");
      console.warn("Or contact the server administrator to update CORS settings.");
    }
    
    // Return empty array for list endpoints
    if (path.includes('/items/')) {
      return [] as T;
    }
    throw error;
  }
}

// Start with minimal fields to avoid 400 errors
const stylistFields = "id,ratings,bio,cover_image,is_featured,profile";

export const directusApi = {
  fetchStylists: () =>
    get<PwaStylist[]>("/items/stylists", {
      fields: stylistFields,
      limit: 50,
    }),

  fetchFeaturedStylists: () =>
    get<PwaStylist[]>("/items/stylists", {
      filter: JSON.stringify({ is_featured: { _eq: true } }),
      fields: stylistFields,
      sort: "-date_updated,-date_created",
      limit: 12,
    }),

  fetchStylist: (id: string) =>
    get<PwaStylist[]>(`/items/stylists`, {
      filter: JSON.stringify({ id: { _eq: id } }),
      fields: stylistFields,
      limit: 1,
    }).then((arr) => arr[0]),

  fetchServices: (stylistId: string) =>
    get<any[]>("/items/services", {
      filter: JSON.stringify({ stylist_id: { _eq: stylistId }, is_active: { _eq: true } }),
      fields: "id,name,description,price,duration,service_category,tags,is_popular,display_order",
      sort: "display_order,price",
    }),

  fetchAllServices: () =>
    get<PwaService[]>("/items/services", {
      filter: JSON.stringify({ is_active: { _eq: true } }),
      fields: "id,name,description,price,duration,service_category,tags,is_popular,display_order,stylist_id,cover_image",
      sort: "display_order,name",
      limit: 200,
    }),

  fetchReviews: (stylistId: string) =>
    get<any[]>("/items/reviews", {
      filter: JSON.stringify({ stylist_id: { _eq: stylistId }, is_verified: { _eq: true } }),
      fields: "id,rating,comment,customer_name,created_at,service_name,is_featured",
      sort: "-created_at",
      limit: 20,
    }),

  fetchSkillsByIds: (ids: number[]) =>
    ids.length === 0
      ? Promise.resolve([] as PwaSkill[])
      : get<PwaSkill[]>("/items/skills", {
          filter: JSON.stringify({ id: { _in: ids } }),
          fields: "id,name,slug,icon",
          limit: 200,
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


