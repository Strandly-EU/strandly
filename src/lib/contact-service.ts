import { createDirectus, rest, staticToken } from '@directus/sdk';
import { logger } from '@/utils/logger';

// Get environment variables - need to construct proper URL
const getDirectusUrl = () => {
  const envUrl = import.meta.env.VITE_DIRECTUS_URL;
  
  // In development, use the full URL
  if (import.meta.env.DEV) {
    return envUrl || 'http://localhost:8055';
  }
  
  // In production, handle proxy vs direct URLs
  // If env URL is a relative path (/api), use the production API directly
  if (envUrl && envUrl.startsWith('/')) {
    // For strandly.eu domains, use api.strandlyeu.com
    if (window.location.hostname.includes('strandlyeu.com')) {
      return 'https://api.strandlyeu.com';
    }
    // Construct absolute URL for other hosts
    const protocol = window.location.protocol;
    const host = window.location.host;
    return `${protocol}//${host}${envUrl}`;
  }
  
  // Use the provided URL or default production API
  return envUrl || 'https://api.strandlyeu.com';
};

// Get the proper Directus URL
const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN;

// Initialize Directus client with admin token only if we have the token
let directus: any = null;

logger.info('Contact service - Directus URL:', DIRECTUS_URL);
logger.debug('Contact service - Directus Token:', DIRECTUS_TOKEN ? 'Present' : 'Missing');

if (DIRECTUS_TOKEN) {
  try {
    directus = createDirectus(DIRECTUS_URL)
      .with(rest())
      .with(staticToken(DIRECTUS_TOKEN));
    logger.success('Directus client initialized for contact service');
  } catch (error) {
    logger.error('Failed to initialize Directus client:', error);
  }
} else {
  logger.warn('Directus token not configured, contact messages will not be saved');
}

export interface ContactMessageData {
  id?: number;
  first_name: string;
  last_name: string;
  email: string;
  subject: string;
  message: string;
  status?: 'new' | 'read' | 'replied';
  created_at?: string;
  updated_at?: string;
}

export const contactService = {
  /**
   * Submit contact message to the database and send email
   * Email will be sent automatically by Directus flow to hello@strandlyeu.com
   */
  async submitContactMessage(contactData: ContactMessageData): Promise<{ success: boolean; error?: string }> {
    try {
      logger.info('Submitting contact message');

      // Store in database (email will be sent by Directus flow automatically)
      const messageData = {
        first_name: contactData.first_name,
        last_name: contactData.last_name,
        email: contactData.email,
        subject: contactData.subject,
        message: contactData.message,
        status: contactData.status || 'new',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Try to create the contact message item in database
      if (directus) {
        try {
          logger.debug('Attempting to save contact message to database');
          // Create contact message item directly via fetch to avoid type issues
          const response = await fetch(`${DIRECTUS_URL}/items/contact_messages`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(messageData),
          });
          
          if (!response.ok) {
            const errorText = await response.text();
            logger.error('Failed to save contact message:', errorText);
            throw new Error(`Failed to save: ${errorText}`);
          }
          
          await response.json(); // Parse response but don't store it
          logger.success('Contact message stored in database');
          logger.debug('📧 Email will be sent by Directus flow to hello@strandlyeu.com');
        } catch (dbError: any) {
          logger.error('Failed to save to database:', dbError);
          logger.warn('Contact message not saved to database');
          // Don't fail completely - user experience matters
        }
      } else {
        logger.debug('Database not available - Directus client not initialized');
        logger.debug('This is expected if VITE_DIRECTUS_TOKEN is not set in .env');
      }
      
      return { success: true };
    } catch (error: any) {
      logger.error('Failed to submit contact message:', error);
      return {
        success: false,
        error: error.message || 'Failed to submit contact message. Please try again later.'
      };
    }
  }
};

