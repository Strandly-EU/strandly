const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8081;

// Add JSON parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Add cookie parsing middleware
const cookieParser = require('cookie-parser');
app.use(cookieParser());

// Global CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }

  next();
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Directus configuration
const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = process.env.VITE_DIRECTUS_TOKEN || 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

// Auth endpoints
// Registration - creates a Directus user and, if stylist, a stylists profile
app.post('/api/auth/register', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      userType, // 'stylist' | 'client'
      phone,
      location,
      specialties,
      experience,
      bio
    } = req.body || {};

    if (!firstName || !lastName || !email || !password || !userType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Resolve role
    // Prefer explicit stylist role id if known; otherwise try to find by name
    let roleId = null;
    try {
      const rolesResp = await fetch(`${DIRECTUS_URL}/roles`, {
        headers: { 'Authorization': `Bearer ${DIRECTUS_TOKEN}` }
      });
      if (rolesResp.ok) {
        const rolesJson = await rolesResp.json();
        const target = (rolesJson.data || []).find(r => {
          if (!r || !r.name) return false;
          const n = String(r.name).toLowerCase();
          return userType === 'stylist' ? n.includes('stylist') : n.includes('client') || n.includes('public');
        });
        roleId = target?.id || null;
      }
    } catch (_) {
      // ignore and fallback
    }

    // Fallback to previously created stylist role id if applicable
    if (!roleId && userType === 'stylist') {
      roleId = '6bc0f8e4-84b4-4225-a78d-d25d333f07de';
    }

    // 1) Create Directus user (admin token)
    const createUserResp = await fetch(`${DIRECTUS_URL}/users`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
        role: roleId || undefined,
        status: 'active'
      })
    });

    if (!createUserResp.ok) {
      const errText = await createUserResp.text();
      return res.status(400).json({ error: `Failed to create user: ${errText}` });
    }

    const createdUser = (await createUserResp.json()).data;

    let stylistProfile = null;
    if (userType === 'stylist') {
      // Parse location "City, Country"
      let location_city = null;
      let location_country = null;
      if (typeof location === 'string' && location.includes(',')) {
        const parts = location.split(',');
        location_city = parts[0].trim();
        location_country = parts.slice(1).join(',').trim();
      } else if (typeof location === 'string') {
        location_city = location.trim();
      }

      const createStylistResp = await fetch(`${DIRECTUS_URL}/items/stylists`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          profile: createdUser.id,
          user_id: createdUser.id,
          headline: bio ? undefined : null,
          bio: bio || `${firstName} ${lastName} stylist`,
          location_city,
          location_country,
          is_featured: false,
          ratings: 5,
          badges: Array.isArray(specialties) ? specialties : undefined,
          service_group_order: Array.isArray(specialties) ? specialties : undefined
        })
      });

      if (!createStylistResp.ok) {
        const errText = await createStylistResp.text();
        return res.status(400).json({ error: `Failed to create stylist profile: ${errText}` });
      }
      stylistProfile = (await createStylistResp.json()).data;
    }

    return res.json({ user: createdUser, stylist: stylistProfile });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const response = await fetch(`${DIRECTUS_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      return res.status(400).json({ error: errorData.errors?.[0]?.message || 'Login failed' });
    }
    
    const data = await response.json();
    const accessToken = data.data.access_token;
    
    // Get user data immediately with the access token
    const userResponse = await fetch(`${DIRECTUS_URL}/users/me`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      }
    });
    
    let userData = null;
    if (userResponse.ok) {
      const userResult = await userResponse.json();
      userData = userResult.data;
    }
    
    // Set cookies with Safari-compatible settings
    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('directus_access_token', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 60 * 60 * 1000 // 1 hour
    });
    
    res.cookie('directus_refresh_token', data.data.refresh_token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    
    // Return user data immediately to avoid additional client request
    res.json({ user: userData || data.data });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('directus_access_token');
  res.clearCookie('directus_refresh_token');
  res.json({ message: 'Logged out successfully' });
});

app.get('/api/users/me', async (req, res) => {
  try {
    const accessToken = req.cookies?.directus_access_token;
    
    if (!accessToken) {
      return res.status(401).json({ error: 'No access token' });
    }
    
    const response = await fetch(`${DIRECTUS_URL}/users/me`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      }
    });
    
    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to fetch user data' });
    }
    
    const userData = await response.json();
    res.json(userData.data);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Import API routes
const stylistAvailabilityRoutes = require('./api/stylist-availability');
const stylistAvailabilityPublicRoutes = require('./api/stylist-availability-public');
const generateAvailabilityRoutes = require('./api/generate-availability');

// Mount API routes
app.use('/api/stylist-availability', stylistAvailabilityRoutes);
app.use('/api/availability', stylistAvailabilityPublicRoutes);
app.use('/api/generate-availability', generateAvailabilityRoutes);

// Proxy other API requests to Directus
app.use('/api', createProxyMiddleware({
  target: DIRECTUS_URL,
  changeOrigin: true,
  pathRewrite: {
    '^/api': '',
  },
  onProxyReq: (_proxyReq, req, res) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
  },
  onProxyRes: (proxyRes) => {
    proxyRes.headers['Access-Control-Allow-Origin'] = '*';
    proxyRes.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
    proxyRes.headers['Access-Control-Allow-Headers'] = 'Origin, X-Requested-With, Content-Type, Accept, Authorization';
  }
}));

// Serve static files from dist directory
app.use(express.static(path.join(__dirname, 'dist')));

// Handle React Router (return index.html for all non-API routes)
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  
});



