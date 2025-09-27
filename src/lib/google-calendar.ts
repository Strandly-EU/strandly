export interface CalendarEvent {
  summary: string;
  description: string;
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
  location?: string;
  attendees?: Array<{
    email: string;
    displayName?: string;
  }>;
}

export interface BookingData {
  date: Date;
  time: string;
  services: Array<{
    id: string;
    name: string;
    price: number | string;
    duration: number;
    description?: string;
  }>;
  total: number;
  stylistName: string;
  customerEmail?: string;
  customerName?: string;
}

export class GoogleCalendarService {
  private apiKey: string;
  private clientId: string;

  constructor(apiKey: string, clientId: string) {
    this.apiKey = apiKey;
    this.clientId = clientId;
  }

  // Initialize Google Calendar API
  async initialize(): Promise<boolean> {
    try {
      // Check if we have the required credentials
      if (!this.apiKey || !this.clientId) {
        console.log('Google Calendar credentials not configured');
        return false;
      }

      // Load Google API script if not already loaded
      if (!window.gapi) {
        await this.loadGoogleAPI();
      }
      
      // Wait for gapi to be available
      let attempts = 0;
      while (!window.gapi && attempts < 10) {
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
      }

      if (!window.gapi) {
        console.log('Google API failed to load');
        return false;
      }
      
      await window.gapi.load('client:auth2', async () => {
        await window.gapi.client.init({
          apiKey: this.apiKey,
          clientId: this.clientId,
          discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest'],
          scope: 'https://www.googleapis.com/auth/calendar'
        });
      });

      return true;
    } catch (error) {
      console.log('Google Calendar initialization failed:', error);
      return false;
    }
  }

  // Load Google API script
  private loadGoogleAPI(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.gapi) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://apis.google.com/js/api.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Google API'));
      document.head.appendChild(script);
    });
  }

  // Sign in to Google
  async signIn(): Promise<boolean> {
    try {
      if (!window.gapi || !window.gapi.auth2) {
        console.log('Google Auth not available');
        return false;
      }
      
      const authInstance = window.gapi.auth2.getAuthInstance();
      if (!authInstance) {
        console.log('Auth instance not available');
        return false;
      }
      
      const user = await authInstance.signIn();
      return user.isSignedIn();
    } catch (error) {
      console.log('Google sign-in failed:', error);
      return false;
    }
  }

  // Sign out from Google
  async signOut(): Promise<void> {
    try {
      const authInstance = window.gapi.auth2.getAuthInstance();
      await authInstance.signOut();
    } catch (error) {
      console.error('Failed to sign out from Google:', error);
    }
  }

  // Check if user is signed in
  isSignedIn(): boolean {
    try {
      const authInstance = window.gapi.auth2.getAuthInstance();
      return authInstance.isSignedIn.get();
    } catch (error) {
      return false;
    }
  }

  // Create calendar event
  async createEvent(bookingData: BookingData): Promise<string | null> {
    try {
      if (!window.gapi || !window.gapi.client) {
        console.log('Google API client not available');
        return null;
      }

      if (!this.isSignedIn()) {
        const signedIn = await this.signIn();
        if (!signedIn) {
          console.log('User sign-in required for calendar events');
          return null;
        }
      }

      const event = this.formatBookingAsEvent(bookingData);
      
      const response = await window.gapi.client.calendar.events.insert({
        calendarId: 'primary',
        resource: event
      });

      return response.result.id;
    } catch (error) {
      console.log('Calendar event creation failed:', error);
      return null;
    }
  }

  // Format booking data as Google Calendar event
  private formatBookingAsEvent(bookingData: BookingData): CalendarEvent {
    const { date, time, services, total, stylistName, customerEmail, customerName } = bookingData;
    
    // Parse time (e.g., "2:30 PM" -> 14:30)
    const [timeStr, period] = time.split(' ');
    const [hours, minutes] = timeStr.split(':').map(Number);
    const hour24 = period === 'PM' && hours !== 12 ? hours + 12 : period === 'AM' && hours === 12 ? 0 : hours;
    
    // Create start and end times
    const startDateTime = new Date(date);
    startDateTime.setHours(hour24, minutes, 0, 0);
    
    // Calculate end time based on total service duration
    const totalDuration = services.reduce((sum, service) => sum + service.duration, 0);
    const endDateTime = new Date(startDateTime.getTime() + totalDuration * 60000);
    
    // Format services description
    const servicesDescription = services.map(service => 
      `• ${service.name} (${service.duration} min) - €${service.price}`
    ).join('\n');
    
    const event: CalendarEvent = {
      summary: `Hair Appointment with ${stylistName}`,
      description: `Hair styling appointment with ${stylistName}\n\nServices:\n${servicesDescription}\n\nTotal: €${total}`,
      start: {
        dateTime: startDateTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      end: {
        dateTime: endDateTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      location: 'Strandly Hair Salon'
    };

    // Add customer as attendee if email provided
    if (customerEmail) {
      event.attendees = [
        {
          email: customerEmail,
          displayName: customerName || 'Customer'
        }
      ];
    }

    return event;
  }

  // Get user's calendar events for a date range
  async getEvents(startDate: Date, endDate: Date): Promise<any[]> {
    try {
      if (!this.isSignedIn()) {
        return [];
      }

      const response = await window.gapi.client.calendar.events.list({
        calendarId: 'primary',
        timeMin: startDate.toISOString(),
        timeMax: endDate.toISOString(),
        singleEvents: true,
        orderBy: 'startTime'
      });

      return response.result.items || [];
    } catch (error) {
      console.error('Failed to get calendar events:', error);
      return [];
    }
  }
}

// Global type declaration for Google API
declare global {
  interface Window {
    gapi: any;
  }
}

// Export singleton instance
export const googleCalendarService = new GoogleCalendarService(
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
  import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
);
