/**
 * Legal Documents API
 * Fetches legal documents from Directus CMS
 */

import directus, { readItems } from '@/lib/directus-client';

export interface LegalDocument {
  id: string;
  slug: string;
  title: string;
  content: string;
  language: string;
  last_updated: string;
  status: 'published' | 'draft' | 'archived';
  sort: number;
}

/**
 * Fetch a legal document by slug
 * @param slug - The document slug (e.g., 'terms', 'cookies', 'datenschutz', 'impressum')
 * @param language - Optional language code (defaults to 'en')
 */
export const fetchLegalDocument = async (
  slug: string,
  language: string = 'en'
): Promise<LegalDocument | null> => {
  try {
    const documents = await directus.request(
      readItems('legal_documents', {
        filter: {
          slug: { _eq: slug },
          language: { _eq: language },
          status: { _eq: 'published' },
        },
        limit: 1,
      })
    );

    if (documents && documents.length > 0) {
      return documents[0] as LegalDocument;
    }
    return null;
  } catch (error) {
    console.error(`Error fetching legal document "${slug}":`, error);
    return null;
  }
};

/**
 * Fetch all legal documents for a given language
 * @param language - Language code (defaults to 'en')
 */
export const fetchAllLegalDocuments = async (
  language: string = 'en'
): Promise<LegalDocument[]> => {
  try {
    const documents = await directus.request(
      readItems('legal_documents', {
        filter: {
          language: { _eq: language },
          status: { _eq: 'published' },
        },
        sort: ['sort'],
      })
    );

    return (documents as LegalDocument[]) || [];
  } catch (error) {
    console.error('Error fetching legal documents:', error);
    return [];
  }
};
