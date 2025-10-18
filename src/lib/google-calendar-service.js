/**
 * Google Calendar Integration Service
 * 
 * Handles creating, updating, and deleting calendar events for bookings
 */

const { google } = require('googleapis');

class GoogleCalendarService {
  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    // Set credentials if we have a refresh token
    if (process.env.GOOGLE_REFRESH_TOKEN) {
      this.oauth2Client.setCredentials({
        refresh_token: process.env.GOOGLE_REFRESH_TOKEN
      });
    }
  }

  /**
   * Create a calendar event for a booking
   */
  async createBookingEvent(bookingData) {
    try {
      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      const event = {
        summary: `Hair Appointment with ${bookingData.stylist.name}`,
        description: this.buildEventDescription(bookingData),
        start: {
          dateTime: this.formatDateTime(bookingData.appointmentDate, bookingData.appointmentTime),
          timeZone: 'Europe/Berlin', // Adjust based on your location
        },
        end: {
          dateTime: this.formatDateTime(bookingData.appointmentDate, bookingData.endTime),
          timeZone: 'Europe/Berlin',
        },
        location: bookingData.stylist.address || bookingData.stylist.location,
        attendees: [
          {
            email: bookingData.user.email,
            displayName: bookingData.user.name,
            responseStatus: 'accepted'
          },
          {
            email: bookingData.stylist.email,
            displayName: bookingData.stylist.name,
            responseStatus: 'accepted'
          }
        ],
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 24 * 60 }, // 1 day before
            { method: 'popup', minutes: 60 },      // 1 hour before
            { method: 'popup', minutes: 30 }       // 30 minutes before
          ],
        },
        colorId: '2', // Green color for confirmed appointments
        visibility: 'private',
        guestsCanModify: false,
        guestsCanInviteOthers: false,
        guestsCanSeeOtherGuests: true
      };

      const response = await calendar.events.insert({
        calendarId: 'primary',
        resource: event,
        sendUpdates: 'all' // Send email notifications to attendees
      });

      return {
        success: true,
        eventId: response.data.id,
        eventLink: response.data.htmlLink,
        eventData: response.data
      };

    } catch (error) {
      console.error('Error creating Google Calendar event:', error);
      return {
        success: false,
        error: error.message,
        details: error
      };
    }
  }

  /**
   * Update an existing calendar event
   */
  async updateBookingEvent(eventId, bookingData) {
    try {
      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      const event = {
        summary: `Hair Appointment with ${bookingData.stylist.name}`,
        description: this.buildEventDescription(bookingData),
        start: {
          dateTime: this.formatDateTime(bookingData.appointmentDate, bookingData.appointmentTime),
          timeZone: 'Europe/Berlin',
        },
        end: {
          dateTime: this.formatDateTime(bookingData.appointmentDate, bookingData.endTime),
          timeZone: 'Europe/Berlin',
        },
        location: bookingData.stylist.address || bookingData.stylist.location,
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 24 * 60 },
            { method: 'popup', minutes: 60 },
            { method: 'popup', minutes: 30 }
          ],
        }
      };

      const response = await calendar.events.update({
        calendarId: 'primary',
        eventId: eventId,
        resource: event,
        sendUpdates: 'all'
      });

      return {
        success: true,
        eventId: response.data.id,
        eventData: response.data
      };

    } catch (error) {
      console.error('Error updating Google Calendar event:', error);
      return {
        success: false,
        error: error.message,
        details: error
      };
    }
  }

  /**
   * Delete a calendar event
   */
  async deleteBookingEvent(eventId) {
    try {
      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      await calendar.events.delete({
        calendarId: 'primary',
        eventId: eventId,
        sendUpdates: 'all'
      });

      return {
        success: true,
        message: 'Event deleted successfully'
      };

    } catch (error) {
      console.error('Error deleting Google Calendar event:', error);
      return {
        success: false,
        error: error.message,
        details: error
      };
    }
  }

  /**
   * Get calendar event by ID
   */
  async getBookingEvent(eventId) {
    try {
      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      const response = await calendar.events.get({
        calendarId: 'primary',
        eventId: eventId
      });

      return {
        success: true,
        eventData: response.data
      };

    } catch (error) {
      console.error('Error getting Google Calendar event:', error);
      return {
        success: false,
        error: error.message,
        details: error
      };
    }
  }

  /**
   * Build event description from booking data
   */
  buildEventDescription(bookingData) {
    const { services, totalAmount, notes, promoCode, discountAmount } = bookingData;
    
    let description = `Services: ${services.map(s => s.name).join(', ')}\n`;
    description += `Total: €${totalAmount.toFixed(2)}\n`;
    
    if (discountAmount && discountAmount > 0) {
      description += `Discount: €${discountAmount.toFixed(2)}\n`;
    }
    
    if (promoCode) {
      description += `Promo Code: ${promoCode}\n`;
    }
    
    if (notes) {
      description += `Notes: ${notes}\n`;
    }
    
    description += `\nBooked via Strandly - Premium Afro Hair Styling\n`;
    description += `Visit: https://strandly.app`;
    
    return description;
  }

  /**
   * Format date and time for Google Calendar
   */
  formatDateTime(date, time) {
    const dateTime = new Date(`${date}T${time}:00`);
    return dateTime.toISOString();
  }

  /**
   * Get authorization URL for OAuth flow
   */
  getAuthUrl() {
    const scopes = [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events'
    ];

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent'
    });
  }

  /**
   * Exchange authorization code for tokens
   */
  async getTokensFromCode(code) {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);
      this.oauth2Client.setCredentials(tokens);
      return {
        success: true,
        tokens
      };
    } catch (error) {
      console.error('Error exchanging code for tokens:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Set user credentials
   */
  setUserCredentials(tokens) {
    this.oauth2Client.setCredentials(tokens);
  }
}

// Export singleton instance
const googleCalendarService = new GoogleCalendarService();
module.exports = googleCalendarService;

