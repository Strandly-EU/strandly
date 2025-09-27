# Google Calendar Integration Setup

This document explains how to set up Google Calendar integration for the Strandly booking system.

## Prerequisites

1. Google Cloud Console account
2. Google Calendar API enabled
3. OAuth 2.0 credentials configured

## Setup Steps

### 1. Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google Calendar API

### 2. Configure OAuth 2.0 Credentials

1. Go to "Credentials" in the Google Cloud Console
2. Click "Create Credentials" → "OAuth 2.0 Client IDs"
3. Set application type to "Web application"
4. Add authorized JavaScript origins:
   - `http://localhost:8081` (for development)
   - `https://yourdomain.com` (for production)
5. Add authorized redirect URIs:
   - `http://localhost:8081` (for development)
   - `https://yourdomain.com` (for production)

### 3. Configure Existing API Key

Since you already have a Google Maps API key, you just need to:

1. Go to "Credentials" in the Google Cloud Console
2. Find your existing API key (the one used for Maps)
3. Edit the API key restrictions
4. Add "Google Calendar API" to the allowed APIs
5. Save the changes

**No new API key needed** - your existing Maps API key will work for both services!

### 4. Environment Variables

The system uses the existing Google Maps API key for Calendar integration. You only need to add the OAuth Client ID:

```env
# Google Calendar OAuth Configuration (uses existing Maps API key)
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
```

**Note:** The system automatically uses `VITE_GOOGLE_MAPS_API_KEY` for both Maps and Calendar APIs.

### 5. Features

The Google Calendar integration provides:

- **Automatic Event Creation**: When a booking is confirmed, a calendar event is automatically created
- **Event Details**: Includes appointment time, services, stylist name, and total cost
- **Smart Scheduling**: Events are created with proper start/end times based on service duration
- **User Authentication**: Users are prompted to sign in to Google to create calendar events
- **Fallback Handling**: If calendar integration fails, booking still completes successfully

### 6. Event Format

Created calendar events include:

- **Title**: "Hair Appointment with [Stylist Name]"
- **Description**: List of services with duration and pricing
- **Start/End Time**: Calculated based on selected time and service duration
- **Location**: "Strandly Hair Salon"
- **Attendees**: Customer email (if provided)

### 7. Testing

To test the integration:

1. Set up the environment variables
2. Start the development server
3. Try booking an appointment
4. You should be prompted to sign in to Google
5. After successful booking, check your Google Calendar for the new event

### 8. Troubleshooting

**Common Issues:**

- **"Calendar integration unavailable"**: Check API key and client ID
- **Authentication failed**: Ensure OAuth credentials are properly configured
- **API quota exceeded**: Check Google Cloud Console for usage limits

**Debug Steps:**

1. Check browser console for error messages
2. Verify environment variables are loaded
3. Ensure Google Calendar API is enabled
4. Check OAuth consent screen configuration

### 9. Production Deployment

For production deployment:

1. Update authorized origins in Google Cloud Console
2. Use production domain in OAuth configuration
3. Set up proper CORS policies
4. Monitor API usage and quotas

## Security Notes

- Never commit API keys to version control
- Use environment variables for all sensitive data
- Regularly rotate API keys
- Monitor API usage for unusual activity
- Implement proper error handling for failed calendar operations
