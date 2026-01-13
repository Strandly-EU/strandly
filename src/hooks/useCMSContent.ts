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

// Cache settings - CMS content doesn't change frequently
const CMS_STALE_TIME = 1000 * 60 * 30; // 30 minutes
const CMS_GC_TIME = 1000 * 60 * 60 * 24; // 24 hours

/**
 * Hook to fetch site settings (hero content)
 */
export function useSiteSettings() {
  return useQuery<SiteSettings | null>({
    queryKey: ['cms', 'site-settings'],
    queryFn: fetchSiteSettings,
    staleTime: CMS_STALE_TIME,
    gcTime: CMS_GC_TIME,
  });
}

/**
 * Hook to fetch How It Works steps
 */
export function useHowItWorksSteps() {
  return useQuery<HowItWorksStep[]>({
    queryKey: ['cms', 'how-it-works-steps'],
    queryFn: fetchHowItWorksSteps,
    staleTime: CMS_STALE_TIME,
    gcTime: CMS_GC_TIME,
  });
}

/**
 * Hook to fetch testimonials
 */
export function useTestimonials() {
  return useQuery<Testimonial[]>({
    queryKey: ['cms', 'testimonials'],
    queryFn: fetchTestimonials,
    staleTime: CMS_STALE_TIME,
    gcTime: CMS_GC_TIME,
  });
}

/**
 * Hook to fetch FAQs
 */
export function useFAQs() {
  return useQuery<FAQ[]>({
    queryKey: ['cms', 'faqs'],
    queryFn: fetchFAQs,
    staleTime: CMS_STALE_TIME,
    gcTime: CMS_GC_TIME,
  });
}
