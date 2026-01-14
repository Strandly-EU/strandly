/**
 * React Query hooks for CMS content
 */

import { useQuery } from '@tanstack/react-query';
import {
  fetchSiteSettings,
  fetchHowItWorksSteps,
  fetchTestimonials,
  fetchFAQs,
  type SiteSettings,
  type HowItWorksStep,
  type Testimonial,
  type FAQ,
} from '@/lib/cms-api';

// Cache settings - Enable auto-refresh for CMS content
const CMS_STALE_TIME = 1000 * 60 * 5; // 5 minutes - data considered fresh
const CMS_GC_TIME = 1000 * 60 * 60 * 24; // 24 hours
const CMS_REFETCH_INTERVAL = 1000 * 60; // Poll every 60 seconds

// Common query options for CMS data
const CMS_QUERY_OPTIONS = {
  staleTime: CMS_STALE_TIME,
  gcTime: CMS_GC_TIME,
  refetchOnWindowFocus: true,    // Refetch when user returns to tab
  refetchInterval: CMS_REFETCH_INTERVAL, // Auto-poll for updates
  refetchIntervalInBackground: false, // Don't poll when tab is hidden
};

/**
 * Hook to fetch site settings (hero content)
 */
export function useSiteSettings() {
  return useQuery<SiteSettings | null>({
    queryKey: ['cms', 'site-settings'],
    queryFn: fetchSiteSettings,
    ...CMS_QUERY_OPTIONS,
  });
}

/**
 * Hook to fetch How It Works steps
 */
export function useHowItWorksSteps() {
  return useQuery<HowItWorksStep[]>({
    queryKey: ['cms', 'how-it-works-steps'],
    queryFn: fetchHowItWorksSteps,
    ...CMS_QUERY_OPTIONS,
  });
}

/**
 * Hook to fetch testimonials
 */
export function useTestimonials() {
  return useQuery<Testimonial[]>({
    queryKey: ['cms', 'testimonials'],
    queryFn: fetchTestimonials,
    ...CMS_QUERY_OPTIONS,
  });
}

/**
 * Hook to fetch FAQs
 */
export function useFAQs() {
  return useQuery<FAQ[]>({
    queryKey: ['cms', 'faqs'],
    queryFn: fetchFAQs,
    ...CMS_QUERY_OPTIONS,
  });
}
