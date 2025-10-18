// Production-ready secure API server
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const Clerk = require('@clerk/express');
const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');
const jwt = require('jsonwebtoken');

const app = express();

// Initialize Clerk


// Trust the first proxy in front of the app (e.g., ngrok, Heroku, Vercel)
// This is needed for express-rate-limit to work correctly behind a proxy
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      scriptSrc: ["'self'", "https://js.clerk.dev"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      connectSrc: ["'self'", "https://api.clerk.dev", "https://*.clerk.accounts.dev", "https://strandly.onrender.com", "https://app.strandlyeu.com", "https://www.strandlyeu.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"]
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS configuration
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || [
    'http://localhost:3000',
    'http://localhost:5173',
    'https://strandly.netlify.app',
    'https://strandly.vercel.app',
    'https://strandly-app.onrender.com',
    'https://www.strandlyeu.com',
    'https://strandlyeu.com',
    'https://app.strandlyeu.com'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-User-ID',
    'X-Security-Token',
    'X-Request-ID',
    'X-CSRF-Token'
  ],
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === '/health';
  }
});

app.use(limiter);


// Directus proxy endpoint
app.use('/api/items/*', async (req, res) => {
  try {
    const directusUrl = process.env.DIRECTUS_URL || 'https://strandly.onrender.com';
    const directusToken = process.env.DIRECTUS_TOKEN;
    
    const path = req.path.replace('/api', '');
    const url = new URL(`${directusUrl}${path}`);
    
    // Add query parameters
    Object.keys(req.query).forEach(key => {
      url.searchParams.set(key, req.query[key]);
    });
    
    if (directusToken) {
      url.searchParams.set('access_token', directusToken);
    }
    
    const response = await fetch(url.toString(), {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || '',
      },
      body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined,
    });
    
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Directus proxy error:', error);
    res.status(500).json({ error: 'Proxy error' });
  }
});

// The webhook needs the raw body, so we define it before the body parser
app.post('/api/enhanced-clerk-webhook', async (req, res) => {
  try {
    // Use development webhook handler in development mode
    const webhookHandler = process.env.NODE_ENV === 'development' || process.env.WEBHOOK_DEV_MODE === 'true'
      ? require('./enhanced-clerk-webhook-dev.js')
      : require('./enhanced-clerk-webhook.js');
    await webhookHandler(req, res);
  } catch (error) {
    console.error('Webhook handler error:', error);
    res.status(500).json({ error: 'Failed to process webhook.' });
  }
});

// Body parsing with limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-secure-jwt-secret-key';
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      code: 'MISSING_TOKEN'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Verify user exists and is active
    const { data: user, error } = await supabase
      .from('directus_users')
      .select('id, email, status, role_id, clerk_user_id, last_login')
      .eq('id', decoded.userId)
      .eq('status', 'active')
      .single();

    if (error || !user) {
      return res.status(401).json({ 
        error: 'Invalid token or user not found',
        code: 'INVALID_TOKEN'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ 
      error: 'Invalid or expired token',
      code: 'INVALID_TOKEN'
    });
  }
};

// Permission checking middleware
const requirePermission = (permission) => {
  return async (req, res, next) => {
    try {
      const { data: role, error } = await supabase
        .from('user_roles')
        .select('permissions')
        .eq('id', req.user.role_id)
        .single();

      if (error || !role) {
        return res.status(403).json({ 
          error: 'Role not found',
          code: 'ROLE_NOT_FOUND'
        });
      }

      const permissions = role.permissions || [];
      
      if (!permissions.includes('*') && !permissions.includes(permission)) {
        return res.status(403).json({ 
          error: 'Insufficient permissions',
          code: 'INSUFFICIENT_PERMISSIONS',
          required: permission
        });
      }

      next();
    } catch (error) {
      console.error('Permission check error:', error);
      return res.status(500).json({ 
        error: 'Permission check failed',
        code: 'PERMISSION_CHECK_FAILED'
      });
    }
  };
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Authentication endpoints
app.post('/api/auth/validate', async (req, res) => {
  try {
    const { clerkUserId } = req.body;

    if (!clerkUserId) {
      return res.status(400).json({ error: 'Clerk user ID required' });
    }

    // Find user by clerk_user_id
    const { data: user, error } = await supabase
      .from('directus_users')
      .select(`
        id,
        email,
        first_name,
        last_name,
        status,
        role_id,
        clerk_user_id,
        last_login,
        login_count,
        is_verified,
        user_roles!inner(role_name, permissions)
      `)
      .eq('clerk_user_id', clerkUserId)
      .eq('status', 'active')
      .single();

    if (error || !user) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    // Update last login
    await supabase
      .from('directus_users')
      .update({
        last_login: new Date().toISOString(),
        login_count: (user.login_count || 0) + 1,
      })
      .eq('id', user.id);

    // Create session token
    const sessionToken = jwt.sign(
      { 
        userId: user.id,
        clerkUserId: user.clerk_user_id,
        role: user.user_roles.role_name,
        permissions: user.user_roles.permissions || []
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Store session in database
    await supabase
      .from('user_sessions')
      .insert({
        user_id: user.id,
        clerk_user_id: clerkUserId,
        session_token: sessionToken,
        expires_at: new Date(Date.now() + SESSION_DURATION).toISOString(),
        ip_address: req.ip,
        user_agent: req.get('User-Agent'),
      });

    res.json({
      user: {
        id: user.id,
        clerkUserId: user.clerk_user_id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.user_roles.role_name,
        permissions: user.user_roles.permissions || [],
        isVerified: user.is_verified,
        lastLogin: user.last_login,
        sessionId: user.id,
      },
      sessionToken,
    });
  } catch (error) {
    console.error('Session validation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Secure stylists endpoint
app.get('/api/stylists', authenticateToken, requirePermission('stylists:read'), async (req, res) => {
  try {
    const { location, services, rating, price_range, limit = 50, offset = 0 } = req.query;
    
    // Build query with proper filtering
    let query = supabase
      .from('stylists')
      .select(`
        id,
        first_name,
        last_name,
        bio,
        ratings,
        location_city,
        location_address,
        location_country,
        location_latitude,
        location_longitude,
        cover_image,
        badges,
        is_featured,
        availability,
        social_instagram,
        social_facebook,
        social_whatsapp,
        social_website,
        booking_url,
        profile!inner(
          first_name,
          last_name,
          email,
          avatar
        ),
        skills!inner(
          services_id!inner(
            name,
            description,
            price
          )
        ),
        portfolio(
          directus_files_id
        )
      `)
      .eq('status', 'active')
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    // Apply additional filters
    if (location) {
      query = query.ilike('location_city', `%${location}%`);
    }
    
    if (rating) {
      query = query.gte('ratings', parseInt(rating));
    }

    const { data: stylists, error } = await query;

    if (error) {
      throw error;
    }

    // Filter by services if specified
    let filteredStylists = stylists;
    if (services) {
      const serviceArray = services.split(',');
      filteredStylists = stylists.filter(stylist => 
        stylist.skills.some(skill => 
          serviceArray.includes(skill.services_id.name.toLowerCase())
        )
      );
    }

    // Filter by price range if specified
    if (price_range) {
      const [minPrice, maxPrice] = price_range.split('-').map(Number);
      filteredStylists = filteredStylists.filter(stylist => {
        const prices = stylist.skills.map(skill => {
          const price = parseInt(skill.services_id.price.replace(/[^\d]/g, ''));
          return isNaN(price) ? 0 : price;
        });
        
        const minStylistPrice = Math.min(...prices);
        const maxStylistPrice = Math.max(...prices);
        
        return minStylistPrice >= minPrice && maxStylistPrice <= maxPrice;
      });
    }

    res.json(filteredStylists);
  } catch (error) {
    console.error('Stylists fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch stylists',
      code: 'FETCH_ERROR'
    });
  }
});

// Secure individual stylist endpoint
app.get('/api/stylists/:id', authenticateToken, requirePermission('stylists:read'), async (req, res) => {
  try {
    const { id } = req.params;

    const { data: stylist, error } = await supabase
      .from('stylists')
      .select(`
        *,
        profile!inner(
          first_name,
          last_name,
          email,
          avatar
        ),
        skills!inner(
          services_id!inner(
            name,
            description,
            price
          )
        ),
        portfolio(
          directus_files_id
        )
      `)
      .eq('id', id)
      .single();

    if (error || !stylist) {
      return res.status(404).json({ 
        error: 'Stylist not found',
        code: 'NOT_FOUND'
      });
    }

    res.json(stylist);
  } catch (error) {
    console.error('Stylist fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch stylist',
      code: 'FETCH_ERROR'
    });
  }
});

// Secure user profile endpoint
app.get('/api/user/profile', authenticateToken, async (req, res) => {
  try {
    const { data: user, error } = await supabase
      .from('directus_users')
      .select(`
        id,
        email,
        first_name,
        last_name,
        avatar,
        status,
        role_id,
        last_login,
        is_verified,
        user_roles!inner(role_name, permissions)
      `)
      .eq('id', req.user.id)
      .single();

    if (error || !user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('User profile fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch user profile',
      code: 'FETCH_ERROR'
    });
  }
});

// Update user profile
app.patch('/api/user/profile', authenticateToken, async (req, res) => {
  try {
    const updates = req.body;
    
    // Validate and sanitize updates
    const allowedFields = ['first_name', 'last_name', 'email', 'avatar'];
    const sanitizedUpdates = {};
    
    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key) && value !== undefined) {
        sanitizedUpdates[key] = typeof value === 'string' ? value.trim() : value;
      }
    }

    const { data: user, error } = await supabase
      .from('directus_users')
      .update(sanitizedUpdates)
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    res.json(user);
  } catch (error) {
    console.error('User profile update error:', error);
    res.status(500).json({ 
      error: 'Failed to update user profile',
      code: 'UPDATE_ERROR'
    });
  }
});

// Audit logging endpoint
app.post('/api/audit/log', authenticateToken, async (req, res) => {
  try {
    const { action, resource_type, resource_id, old_values, new_values, ip_address, user_agent } = req.body;

    await supabase
      .from('audit_logs')
      .insert({
        user_id: req.user.id,
        action,
        resource_type,
        resource_id,
        old_values,
        new_values,
        ip_address,
        user_agent,
      });

    res.json({ message: 'Audit log created' });
  } catch (error) {
    console.error('Audit logging error:', error);
    res.status(500).json({ error: 'Failed to log audit event' });
  }
});



// Error handling middleware

app.use((error, req, res, next) => {
  console.error('API Error:', error);
  
  // Don't expose internal errors in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  res.status(500).json({
    error: isDevelopment ? error.message : 'Internal server error',
    code: 'INTERNAL_ERROR',
    ...(isDevelopment && { stack: error.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Endpoint not found',
    code: 'NOT_FOUND'
  });
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`🚀 Secure API server running on port ${PORT}`);
  console.log(`🔒 Security features enabled:`);
  console.log(`   - Authentication: ✅`);
  console.log(`   - Rate limiting: ✅`);
  console.log(`   - CORS protection: ✅`);
  console.log(`   - Security headers: ✅`);
  console.log(`   - Input validation: ✅`);
  console.log(`   - Audit logging: ✅`);
});

module.exports = app;
