
import { createDirectus, rest, createItem } from '@directus/sdk';
import { PwaStylist } from './directus';

const directus = createDirectus(import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com').with(rest());

const DIRECTUS_TOKEN = (import.meta.env.VITE_DIRECTUS_TOKEN as string | undefined)?.trim() || "roMpGoZoOCwObs13v0SDx1UcjEMsIo3u";

async function getAdminToken() {
    if (DIRECTUS_TOKEN) {
        return DIRECTUS_TOKEN
    }
    const authResponse = await directus.login({
        email: 'admin@example.com',
        password: 'password',
    });
    return authResponse.access_token;
}

export async function addStylist(stylistData: Partial<PwaStylist>): Promise<PwaStylist> {
  try {
    const response = await directus.request(createItem('stylists', stylistData, {
        headers: {
            Authorization: `Bearer ${await getAdminToken()}`,
        }
    }));
    return response as PwaStylist;
  } catch (error) {
    console.error('Error creating stylist:', error);
    throw error;
  }
}
