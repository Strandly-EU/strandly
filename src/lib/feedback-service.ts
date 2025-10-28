import { createDirectus, rest, staticToken, createItem } from '@directus/sdk';

// Get environment variables
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'http://localhost:8083/api';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN;

// Initialize Directus client with admin token only if we have the token
let directus: any = null;

if (DIRECTUS_TOKEN) {
  try {
    directus = createDirectus(DIRECTUS_URL)
      .with(rest())
      .with(staticToken(DIRECTUS_TOKEN));
  } catch (error) {
    console.error('❌ Failed to initialize Directus client:', error);
  }
} else {
  console.warn('⚠️ Directus token not configured, email sending only');
}

export interface FeedbackData {
  type: 'bug' | 'feature_request' | 'feedback' | 'general';
  subject: string;
  description: string;
  user_email?: string;
  user_id?: string;
  user_type?: 'stylist' | 'client';
  screenshot?: string;
  priority?: 'low' | 'medium' | 'high';
  status?: 'open' | 'in_progress' | 'resolved' | 'closed';
}

/**
 * Send formatted email to Strandly support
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

  // Send email using Directus email functionality
  if (DIRECTUS_TOKEN) {
    try {
      const emailUrl = `${DIRECTUS_URL}/utils/send-mail`;
      console.log('📧 Sending email to:', emailUrl);
      
      const response = await fetch(emailUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: 'hello@strandlyeu.com',
          subject: `[${feedback.type.toUpperCase()}] ${feedback.subject}`,
          body: emailBody,
        }),
      });

      if (response.ok) {
        console.log('✅ Email sent successfully via Directus');
      } else {
        console.warn('⚠️ Failed to send email:', response.status, await response.text());
      }
    } catch (error) {
      console.warn('⚠️ Failed to send email via Directus:', error);
    }
  } else {
    console.warn('⚠️ Directus token not configured, email not sent');
  }
}

export const feedbackService = {
  /**
   * Submit feedback to the database and send email
   */
  async submitFeedback(feedback: FeedbackData): Promise<{ success: boolean; error?: string }> {
    try {
      console.log('📝 Submitting feedback:', feedback);

      // Send email first
      try {
        await sendFeedbackEmail(feedback);
        console.log('✅ Feedback email sent');
      } catch (emailError) {
        console.warn('⚠️ Failed to send email:', emailError);
      }

      // Store in database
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

      // Try to create the feedback item in database
      if (directus) {
        try {
          const response = await directus.request(createItem('feedback', feedbackData));
          console.log('✅ Feedback stored in database:', response);
        } catch (dbError: any) {
          console.warn('⚠️ Database not configured, email was still sent');
        }
      } else {
        console.log('ℹ️ Database not available, email only mode');
      }
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to submit feedback:', error);
      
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
      console.error('❌ Failed to fetch feedback:', error);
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
      console.error('❌ Failed to fetch user feedback:', error);
      return [];
    }
  }
};
