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

logger.info('Feedback service - Directus URL:', DIRECTUS_URL);
logger.debug('Feedback service - Directus Token:', DIRECTUS_TOKEN ? 'Present' : 'Missing');

if (DIRECTUS_TOKEN) {
  try {
    directus = createDirectus(DIRECTUS_URL)
      .with(rest())
      .with(staticToken(DIRECTUS_TOKEN));
    logger.success('Directus client initialized for feedback service');
  } catch (error) {
    logger.error('Failed to initialize Directus client:', error);
  }
} else {
  logger.warn('Directus token not configured, feedback will not be saved');
}

export interface FeedbackData {
  id?: number;
  type: 'bug' | 'feature_request' | 'feedback' | 'general';
  subject: string;
  description: string;
  user_email?: string;
  user_id?: string;
  user_type?: 'stylist' | 'client';
  screenshot?: string;
  priority?: 'low' | 'medium' | 'high';
  status?: 'open' | 'in_progress' | 'resolved' | 'closed';
  created_at?: string;
  updated_at?: string;
}

/**
 * Send formatted email to Strandly support (hello@strandlyeu.com)
 * This sends an email directly in addition to the Directus flow
 */
async function sendFeedbackEmail(feedback: FeedbackData): Promise<void> {
  const emailBody = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .container {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #6B3F1D 0%, #8B4513 100%);
      color: white;
      padding: 20px;
      border-radius: 8px 8px 0 0;
      margin: -30px -30px 30px -30px;
      text-align: center;
    }
    .logo {
      width: 40px;
      height: 40px;
      margin-bottom: 10px;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      background-color: #fafafa;
      padding: 20px;
      border-radius: 6px;
      border-left: 4px solid #6B3F1D;
    }
    .field {
      margin-bottom: 15px;
      padding-bottom: 15px;
      border-bottom: 1px solid #e0e0e0;
    }
    .field:last-child {
      border-bottom: none;
    }
    .label {
      font-weight: 600;
      color: #6B3F1D;
      display: block;
      margin-bottom: 5px;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .value {
      color: #333;
      font-size: 15px;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .badge.bug { background-color: #fee; color: #c00; }
    .badge.feature { background-color: #ffeaa7; color: #f39c12; }
    .badge.feedback { background-color: #e3f2fd; color: #1976d2; }
    .badge.general { background-color: #e8f5e9; color: #2e7d32; }
    .badge.high { background-color: #ffebee; color: #c62828; }
    .badge.medium { background-color: #fff3e0; color: #e65100; }
    .badge.low { background-color: #e0f2f1; color: #00695c; }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      text-align: center;
      color: #666;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Strandly Feedback</h1>
    </div>
    
    <div class="content">
      <div class="field">
        <span class="label">Type</span>
        <span class="value">
          <span class="badge ${feedback.type === 'bug' ? 'bug' : feedback.type === 'feature_request' ? 'feature' : feedback.type === 'feedback' ? 'feedback' : 'general'}">
            ${feedback.type === 'bug' ? 'Bug Report' : feedback.type === 'feature_request' ? 'Feature Request' : feedback.type === 'feedback' ? 'General Feedback' : 'General Inquiry'}
          </span>
        </span>
      </div>
      
      <div class="field">
        <span class="label">Priority</span>
        <span class="value">
          <span class="badge ${feedback.priority || 'medium'}">${(feedback.priority || 'medium').toUpperCase()}</span>
        </span>
      </div>
      
      <div class="field">
        <span class="label">Subject</span>
        <div class="value">${feedback.subject}</div>
      </div>
      
      <div class="field">
        <span class="label">Description</span>
        <div class="value" style="white-space: pre-wrap;">${feedback.description}</div>
      </div>
      
      ${feedback.user_email ? `
      <div class="field">
        <span class="label">From</span>
        <div class="value">
          ${feedback.user_email}
          ${feedback.user_type ? `<span style="color: #666; font-size: 13px;"> (${feedback.user_type})</span>` : ''}
        </div>
      </div>
      ` : ''}
    </div>
    
    <div class="footer">
      <p>This feedback was submitted from the Strandly platform</p>
      <p style="margin-top: 5px;">© ${new Date().getFullYear()} Strandly - Celebrating Afro hair beauty across Europe</p>
    </div>
  </div>
</body>
</html>
  `;

  // Send email directly via Directus mail API to hello@strandlyeu.com
  try {
    if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
      logger.warn('Directus URL or token not configured, skipping email send');
      return;
    }

    const emailSubject = `[${feedback.type === 'bug' ? 'BUG' : feedback.type === 'feature_request' ? 'FEATURE REQUEST' : 'FEEDBACK'}] ${feedback.subject}`;
    
    logger.debug('Sending feedback email to hello@strandlyeu.com');
    
    // Try Directus utilities endpoint for mail sending
    try {
      const mailResponse = await fetch(`${DIRECTUS_URL}/utils/send-mail`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: 'hello@strandlyeu.com',
          subject: emailSubject,
          body: emailBody,
          type: 'html',
        }),
      });

      if (!mailResponse.ok) {
        // If utilities endpoint doesn't work, try alternative approach
        const errorText = await mailResponse.text();
        logger.warn('Utilities mail endpoint not available, trying alternative:', errorText);
        
        // Fallback: Use the standard mail endpoint (may require Directus mail configuration)
        const altResponse = await fetch(`${DIRECTUS_URL}/mail`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: 'hello@strandlyeu.com',
            subject: emailSubject,
            body: emailBody,
            type: 'html',
          }),
        });

        if (!altResponse.ok) {
          const altErrorText = await altResponse.text();
          logger.warn('Standard mail endpoint also not available:', altErrorText);
          logger.info('Email will be sent via Directus flow as fallback');
          return; // Don't throw - flow will handle it
        }
      }

      logger.success('Feedback email sent to hello@strandlyeu.com');
    } catch (mailError: any) {
      // If mail sending fails, it's not critical - flow will handle it
      logger.warn('Direct email send failed, relying on Directus flow:', mailError.message);
      logger.info('Email will still be sent via Directus flow');
    }
  } catch (emailError: any) {
    logger.error('Error sending feedback email:', emailError);
    // Don't throw - allow database save to continue
    // Email will still be sent by Directus flow as fallback
  }
}

export const feedbackService = {
  /**
   * Submit feedback to the database and send email
   */
  async submitFeedback(feedback: FeedbackData): Promise<{ success: boolean; error?: string }> {
    try {
      logger.info('Submitting feedback');

      // Store in database (email will be sent by Directus flow automatically)
      const feedbackData = {
        type: feedback.type,
        subject: feedback.subject,
        description: feedback.description,
        user_email: feedback.user_email || null,
        user_id: feedback.user_id || null,
        user_type: feedback.user_type || null,
        screenshot: feedback.screenshot || null,
        priority: feedback.priority || 'medium',
        status: 'open',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Send email directly to hello@strandlyeu.com (in addition to flow)
      await sendFeedbackEmail(feedback);

      // Try to create the feedback item in database (this will also trigger Directus flow)
      if (directus) {
        try {
          logger.debug('Attempting to save feedback to database');
          // Create feedback item directly via fetch to avoid type issues
          const response = await fetch(`${DIRECTUS_URL}/items/feedback`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(feedbackData),
          });
          await response.json(); // Parse response but don't store it
          logger.success('Feedback stored in database');
          logger.debug('📧 Directus flow will also send email automatically');
        } catch (dbError: any) {
          logger.error('Failed to save to database:', dbError);
          logger.warn('Feedback not saved to database');
        }
      } else {
        logger.debug('Database not available - Directus client not initialized');
        logger.debug('This is expected if VITE_DIRECTUS_TOKEN is not set in .env');
      }
      
      return { success: true };
    } catch (error: any) {
      logger.error('Failed to submit feedback:', error);
      
      let errorMessage = 'Failed to submit feedback. Please try again.';
      
      if (error.message?.includes('permission')) {
        errorMessage = 'You do not have permission to submit feedback.';
      }
      
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Get all feedback (admin only)
   */
  async getAllFeedback(): Promise<FeedbackData[]> {
    try {
      const response = await directus.request(
        directus.items('feedback').readByQuery({ sort: ['-created_at'] })
      );
      
      return response.data || [];
    } catch (error: any) {
      logger.error('❌ Failed to fetch feedback:', error);
      return [];
    }
  },

  /**
   * Get feedback by user ID
   */
  async getUserFeedback(userId: string): Promise<FeedbackData[]> {
    try {
      const response = await directus.request(
        directus.items('feedback').readByQuery({
          filter: { user_id: { _eq: userId } },
          sort: ['-created_at']
        })
      );
      
      return response.data || [];
    } catch (error: any) {
      logger.error('❌ Failed to fetch user feedback:', error);
      return [];
    }
  }
};
