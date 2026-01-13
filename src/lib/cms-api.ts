/**
 * CMS API helpers for fetching landing page content from Directus
 */

import { getDirectusApiBaseUrl } from './api-config';

// Types
export interface SiteSettings {
  id: number;
  hero_title: string;
  hero_subtitle: string;
  hero_image: string | null;
  hero_search_placeholder_service: string;
  hero_search_placeholder_location: string;
}

export interface HowItWorksStep {
  id: number;
  title: string;
  description: string;
  icon: string;
  sort: number;
  status: string;
}

export interface Testimonial {
  id: number;
  name: string;
  location: string;
  rating: number;
  text: string;
  image: string | null;
  service: string;
  sort: number;
  status: string;
}

export interface FAQ {
  id: number;
  question: string;
  answer: string;
  sort: number;
  status: string;
}

const API_BASE = getDirectusApiBaseUrl();

/**
 * Fetch site settings (singleton)
 */
export async function fetchSiteSettings(): Promise<SiteSettings | null> {
  try {
    const response = await fetch(`${API_BASE}/items/site_settings`);
    if (!response.ok) return null;
    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Failed to fetch site settings:', error);
    return null;
  }
}

/**
 * Fetch How It Works steps
 */
export async function fetchHowItWorksSteps(): Promise<HowItWorksStep[]> {
  try {
    const response = await fetch(
      `${API_BASE}/items/how_it_works_steps?filter[status][_eq]=published&sort=sort`
    );
    if (!response.ok) return [];
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Failed to fetch how it works steps:', error);
    return [];
  }
}

/**
 * Fetch testimonials
 */
export async function fetchTestimonials(): Promise<Testimonial[]> {
  try {
    const response = await fetch(
      `${API_BASE}/items/testimonials?filter[status][_eq]=published&sort=sort`
    );
    if (!response.ok) return [];
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Failed to fetch testimonials:', error);
    return [];
  }
}

/**
 * Fetch FAQs
 */
export async function fetchFAQs(): Promise<FAQ[]> {
  try {
    const response = await fetch(
      `${API_BASE}/items/faqs?filter[status][_eq]=published&sort=sort`
    );
    if (!response.ok) return [];
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Failed to fetch FAQs:', error);
    return [];
  }
}

/**
 * Get Directus asset URL
 */
export function getAssetUrl(assetId: string | null): string | null {
  if (!assetId) return null;
  return `${API_BASE}/assets/${assetId}`;
}
