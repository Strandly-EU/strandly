# Quick Google Calendar Setup

## ✅ Good News!
You already have a Google Maps API key that can be used for Calendar integration!

## 🔧 What You Need to Do

### 1. Update Your Existing API Key
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to "APIs & Services" → "Credentials"
3. Find your existing API key (the one used for Maps)
4. Click "Edit" on the API key
5. Under "API restrictions", add "Google Calendar API"
6. Save the changes

### 2. Create OAuth 2.0 Client ID
1. In the same "Credentials" section
2. Click "Create Credentials" → "OAuth 2.0 Client IDs"
3. Choose "Web application"
4. Add authorized origins:
   - `http://localhost:8081` (development)
   - `https://yourdomain.com` (production)
5. Copy the Client ID

### 3. Update Environment Variables
Replace `your_google_client_id_here` in these files with your actual Client ID:

- `env.render`
- `netlify.toml` 
- `render.yaml`

## 🎯 That's It!

Your existing Maps API key will now work for both:
- ✅ Google Maps (stylist locations)
- ✅ Google Calendar (booking events)

## 🧪 Test It
1. Start your development server
2. Try booking an appointment
3. You should be prompted to sign in to Google
4. After booking, check your Google Calendar for the new event

## 🔍 Troubleshooting
If calendar integration doesn't work:
1. Check browser console for errors
2. Verify the Client ID is correct
3. Ensure Google Calendar API is enabled
4. Check that OAuth consent screen is configured

