import { createDirectus, rest, staticToken, createItem } from '@directus/sdk';

// Get environment variables
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL;
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('❌ Missing required environment variables for feedback service');
}

// Initialize Directus client with admin token
const directus = createDirectus(DIRECTUS_URL || '')
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN || ''));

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

export const feedbackService = {
  /**
   * Submit feedback to the database
   */
  async submitFeedback(feedback: FeedbackData): Promise<{ success: boolean; error?: string }> {
    try {
      console.log('📝 Submitting feedback:', feedback);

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

      // Try to create the feedback item
      const response = await directus.request(createItem('feedback', feedbackData));
      
      console.log('✅ Feedback submitted successfully:', response);
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to submit feedback:', error);
      
      // Return user-friendly error message
      let errorMessage = 'Failed to submit feedback. Please try again.';
      
      if (error.message?.includes('feedback')) {
        errorMessage = 'The feedback collection does not exist in the database. Please contact support directly.';
      } else if (error.message?.includes('permission')) {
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

