/**
 * useLegalDocument Hook
 * React Query hook for fetching legal documents from Directus
 */

import { useQuery } from '@tanstack/react-query';
import { fetchLegalDocument, fetchAllLegalDocuments, LegalDocument } from '@/lib/legal-documents-api';

/**
 * Hook to fetch a single legal document by slug
 */
export const useLegalDocument = (slug: string, language: string = 'en') => {
  return useQuery<LegalDocument | null>({
    queryKey: ['legal-document', slug, language],
    queryFn: () => fetchLegalDocument(slug, language),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 60 * 24, // 24 hours cache
    retry: 2,
    refetchOnWindowFocus: true,    // Refetch when user returns to tab
    refetchInterval: 1000 * 60,    // Poll every 60 seconds
    refetchIntervalInBackground: false,
  });
};

/**
 * Hook to fetch all legal documents for a language
 */
export const useLegalDocuments = (language: string = 'en') => {
  return useQuery<LegalDocument[]>({
    queryKey: ['legal-documents', language],
    queryFn: () => fetchAllLegalDocuments(language),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 60 * 24, // 24 hours cache
    retry: 2,
    refetchOnWindowFocus: true,
    refetchInterval: 1000 * 60,
    refetchIntervalInBackground: false,
  });
};

export type { LegalDocument };
