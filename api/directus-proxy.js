// Vercel serverless function to proxy Directus API requests
const DIRECTUS_URL = 'https://kopilot.sliplane.app';
const DIRECTUS_TOKEN = 'roMpGoZoOCwObs13v0SDx1UcjEMsIo3u';

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    const { path, ...queryParams } = req.query;
    const apiPath = Array.isArray(path) ? path.join('/') : path || '';
    
    // Handle auth-specific endpoints
    if (apiPath.startsWith('auth/')) {
      return handleAuthEndpoint(req, res, apiPath);
    }
    
    // Handle users endpoints
    if (apiPath.startsWith('users/')) {
      return handleUsersEndpoint(req, res, apiPath);
    }
    
    // Handle booking endpoints
    if (apiPath.startsWith('bookings/')) {
      return handleBookingEndpoint(req, res, apiPath);
    }
    
    // Default to generic Directus API proxy
    return handleGenericEndpoint(req, res, apiPath, queryParams);
    
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Handle authentication endpoints
async function handleAuthEndpoint(req, res, apiPath) {
  const { method, body } = req;
  
  switch (apiPath) {
    case 'auth/login':
      if (method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      
      try {
        const { email, password } = JSON.parse(body);
        
        // Authenticate with Directus
        const authResponse = await fetch(`${DIRECTUS_URL}/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
            mode: 'cookie'
          })
        });
        
        if (!authResponse.ok) {
          const errorData = await authResponse.json();
          return res.status(401).json({ 
            error: errorData.errors?.[0]?.message || 'Invalid credentials' 
          });
        }
        
        const authData = await authResponse.json();
        
        // Set the access token as a cookie
        res.setHeader('Set-Cookie', [
          `directus_access_token=${authData.data.access_token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=3600`,
          `directus_refresh_token=${authData.data.refresh_token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`
        ]);
        
        return res.status(200).json({ 
          message: 'Login successful',
          user: authData.data.user 
        });
        
      } catch (error) {
        console.error('Login error:', error);
        return res.status(400).json({ error: 'Invalid request data' });
      }
      
    case 'auth/logout':
      if (method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      
      // Clear cookies
      res.setHeader('Set-Cookie', [
        'directus_access_token=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0',
        'directus_refresh_token=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'
      ]);
      
      return res.status(200).json({ message: 'Logout successful' });
      
    case 'auth/refresh':
      if (method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      
      try {
        const refreshToken = req.cookies?.directus_refresh_token;
        
        if (!refreshToken) {
          return res.status(401).json({ error: 'No refresh token provided' });
        }
        
        const refreshResponse = await fetch(`${DIRECTUS_URL}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            refresh_token: refreshToken,
            mode: 'cookie'
          })
        });
        
        if (!refreshResponse.ok) {
          return res.status(401).json({ error: 'Invalid refresh token' });
        }
        
        const refreshData = await refreshResponse.json();
        
        // Update cookies
        res.setHeader('Set-Cookie', [
          `directus_access_token=${refreshData.data.access_token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=3600`,
          `directus_refresh_token=${refreshData.data.refresh_token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`
        ]);
        
        return res.status(200).json({ 
          message: 'Token refreshed successfully',
          user: refreshData.data.user 
        });
        
      } catch (error) {
        console.error('Refresh error:', error);
        return res.status(400).json({ error: 'Invalid request data' });
      }
      
    case 'auth/forgot-password':
      if (method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      
      try {
        const { email } = JSON.parse(body);
        
        const forgotResponse = await fetch(`${DIRECTUS_URL}/auth/password/request`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email })
        });
        
        if (!forgotResponse.ok) {
          const errorData = await forgotResponse.json();
          return res.status(400).json({ 
            error: errorData.errors?.[0]?.message || 'Failed to send reset email' 
          });
        }
        
        return res.status(200).json({ message: 'Password reset email sent' });
        
      } catch (error) {
        console.error('Forgot password error:', error);
        return res.status(400).json({ error: 'Invalid request data' });
      }
      
    case 'auth/reset-password':
      if (method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      
      try {
        const { token, password } = JSON.parse(body);
        
        const resetResponse = await fetch(`${DIRECTUS_URL}/auth/password/reset`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token, password })
        });
        
        if (!resetResponse.ok) {
          const errorData = await resetResponse.json();
          return res.status(400).json({ 
            error: errorData.errors?.[0]?.message || 'Failed to reset password' 
          });
        }
        
        return res.status(200).json({ message: 'Password reset successful' });
        
      } catch (error) {
        console.error('Reset password error:', error);
        return res.status(400).json({ error: 'Invalid request data' });
      }
      
    default:
      return res.status(404).json({ error: 'Auth endpoint not found' });
  }
}

// Handle users endpoints
async function handleUsersEndpoint(req, res, apiPath) {
  const { method, body } = req;
  
  // Get access token from cookies
  const accessToken = req.cookies?.directus_access_token;
  
  if (!accessToken) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  switch (apiPath) {
    case 'users/me':
      if (method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      
      try {
        const userResponse = await fetch(`${DIRECTUS_URL}/users/me`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          }
        });
        
        if (!userResponse.ok) {
          if (userResponse.status === 401) {
            return res.status(401).json({ error: 'Invalid or expired token' });
          }
          const errorData = await userResponse.json();
          return res.status(userResponse.status).json({ 
            error: errorData.errors?.[0]?.message || 'Failed to fetch user data' 
          });
        }
        
        const userData = await userResponse.json();
        return res.status(200).json(userData.data);
        
      } catch (error) {
        console.error('Get user error:', error);
        return res.status(500).json({ error: 'Failed to fetch user data' });
      }
      
    case 'users':
      if (method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      
      try {
        const userData = JSON.parse(body);
        
        // Create user with Directus
        const createResponse = await fetch(`${DIRECTUS_URL}/users`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          },
          body: JSON.stringify({
            first_name: userData.firstName,
            last_name: userData.lastName,
            email: userData.email,
            password: userData.password,
            role: userData.userType === 'stylist' ? 'stylist' : 'client',
            status: 'active'
          })
        });
        
        if (!createResponse.ok) {
          const errorData = await createResponse.json();
          return res.status(400).json({ 
            error: errorData.errors?.[0]?.message || 'Failed to create user' 
          });
        }
        
        const newUser = await createResponse.json();
        return res.status(201).json(newUser.data);
        
      } catch (error) {
        console.error('Create user error:', error);
        return res.status(400).json({ error: 'Invalid request data' });
      }
      
    default:
      return res.status(404).json({ error: 'Users endpoint not found' });
  }
}

// Handle booking endpoints
async function handleBookingEndpoint(req, res, apiPath) {
  const { method, body } = req;
  
  // Get access token from cookies
  const accessToken = req.cookies?.directus_access_token;
  
  if (!accessToken) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  switch (apiPath) {
    case 'bookings':
      if (method === 'POST') {
        try {
          const bookingData = JSON.parse(body);
          
          // Create appointment in Directus
          const createResponse = await fetch(`${DIRECTUS_URL}/items/appointments`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            },
            body: JSON.stringify({
              stylist_id: parseInt(bookingData.stylistId),
              user_id: bookingData.userId,
              appointment_date: bookingData.date,
              appointment_time: bookingData.time,
              services: bookingData.services,
              total_amount: bookingData.total,
              discount_amount: bookingData.discount,
              promo_code: bookingData.promoCode,
              payment_method: bookingData.paymentMethod,
              payment_intent_id: bookingData.paymentIntentId,
              status: 'pending',
              notes: bookingData.notes || ''
            })
          });
          
          if (!createResponse.ok) {
            const errorData = await createResponse.json();
            return res.status(400).json({ 
              error: errorData.errors?.[0]?.message || 'Failed to create booking' 
            });
          }
          
          const newBooking = await createResponse.json();
          return res.status(201).json(newBooking.data);
          
        } catch (error) {
          console.error('Create booking error:', error);
          return res.status(400).json({ error: 'Invalid request data' });
        }
      } else if (method === 'GET') {
        try {
          // Get user's appointments
          const appointmentsResponse = await fetch(`${DIRECTUS_URL}/items/appointments`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            }
          });
          
          if (!appointmentsResponse.ok) {
            return res.status(appointmentsResponse.status).json({ 
              error: 'Failed to fetch appointments' 
            });
          }
          
          const appointments = await appointmentsResponse.json();
          return res.status(200).json(appointments.data);
          
        } catch (error) {
          console.error('Get bookings error:', error);
          return res.status(500).json({ error: 'Failed to fetch bookings' });
        }
      } else {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      
    case 'bookings/availability':
      if (method === 'POST') {
        try {
          const { stylistId, date } = JSON.parse(body);
          
          // Check stylist availability for the given date
          const stylistResponse = await fetch(`${DIRECTUS_URL}/items/stylists/${stylistId}`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
              'Content-Type': 'application/json',
            }
          });
          
          if (!stylistResponse.ok) {
            return res.status(404).json({ error: 'Stylist not found' });
          }
          
          const stylist = await stylistResponse.json();
          
          // Get existing appointments for the date
          const filterParams = new URLSearchParams({
            filter: JSON.stringify({
              stylist_id: { _eq: parseInt(stylistId) },
              appointment_date: { _eq: date },
              status: { _in: ['pending', 'confirmed'] }
            })
          });
          
          const appointmentsResponse = await fetch(`${DIRECTUS_URL}/items/appointments?${filterParams}`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
              'Content-Type': 'application/json',
            }
          });
          
          const appointments = await appointmentsResponse.json();
          const bookedTimes = appointments.data?.map(a => a.appointment_time) || [];
          
          // Generate available time slots based on stylist availability
          const dayOfWeek = new Date(date).toLocaleDateString('en-US', { weekday: 'lowercase' });
          const availability = stylist.data.availability?.[dayOfWeek];
          
          if (!availability || availability === 'closed') {
            return res.status(200).json({ available: false, message: 'Stylist is closed on this day' });
          }
          
          // Generate time slots (every 15 minutes)
          const timeSlots = [];
          const startTime = new Date(`2000-01-01T${availability.start}`);
          const endTime = new Date(`2000-01-01T${availability.end}`);
          
          for (let time = new Date(startTime); time < endTime; time.setMinutes(time.getMinutes() + 15)) {
            const timeString = time.toLocaleTimeString('en-US', { 
              hour: 'numeric', 
              minute: '2-digit',
              hour12: true 
            });
            
            if (!bookedTimes.includes(timeString)) {
              timeSlots.push(timeString);
            }
          }
          
          return res.status(200).json({ 
            available: true, 
            timeSlots,
            stylistAvailability: availability
          });
          
        } catch (error) {
          console.error('Check availability error:', error);
          return res.status(400).json({ error: 'Invalid request data' });
        }
      } else {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      
    default:
      return res.status(404).json({ error: 'Booking endpoint not found' });
  }
}

// Handle generic Directus API endpoints
async function handleGenericEndpoint(req, res, apiPath, queryParams) {
  // Build the Directus API URL
  const directusUrl = new URL(`/${apiPath}`, DIRECTUS_URL);
  
  // Add query parameters
  Object.entries(queryParams).forEach(([key, value]) => {
    if (value) {
      directusUrl.searchParams.set(key, value);
    }
  });
  
  // Add the access token
  directusUrl.searchParams.set('access_token', DIRECTUS_TOKEN);

  console.log('Proxying request to:', directusUrl.toString());

  // Make the request to Directus
  const response = await fetch(directusUrl.toString(), {
    method: req.method,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
    },
    body: req.method !== 'GET' ? req.body : undefined,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Directus API error:', response.status, errorText);
    return res.status(response.status).json({ error: errorText });
  }

  const data = await response.json();
  res.status(200).json(data);
}
