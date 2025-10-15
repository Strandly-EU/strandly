// Secure Directus configuration to replace insecure setup
const express = require('express');
const { createDirectus, rest, authentication, staticToken } = require('@directus/sdk');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://api.clerk.dev", "https://*.clerk.accounts.dev", "https://strandly.onrender.com"],
    },
  },
}));

// CORS configuration
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || [
    'http://localhost:3000',
    'http://localhost:5173',
    'https://strandly.netlify.app',
    'https://strandly.vercel.app'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-User-ID',
    'X-Security-Token',
    'X-Request-ID'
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
});

app.use(limiter);

// Body parsing with limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Secure Directus client configuration
const createSecureDirectusClient = (userToken) => {
  const client = createDirectus(process.env.DIRECTUS_URL || 'https://strandly.onrender.com')
    .with(rest())
    .with(authentication());

  // Use user token instead of static token for security
  if (userToken) {
    client.setToken(userToken);
  }

  return client;
};

// Authentication middleware for Directus
const authenticateDirectusUser = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      code: 'MISSING_TOKEN'
    });
  }

  try {
    // Validate token with Directus
    const client = createSecureDirectusClient(token);
    const user = await client.request(readMe());
    
    if (!user || !user.id) {
      return res.status(401).json({ 
        error: 'Invalid token',
        code: 'INVALID_TOKEN'
      });
    }

    req.user = user;
    req.directusClient = client;
    next();
  } catch (error) {
    console.error('Directus authentication error:', error);
    return res.status(401).json({ 
      error: 'Authentication failed',
      code: 'AUTH_FAILED'
    });
  }
};

// Permission checking middleware
const requirePermission = (permission) => {
  return async (req, res, next) => {
    try {
      // Check if user has required permission
      const { data: role } = await req.directusClient.request(
        readItem('user_roles', req.user.role, {
          fields: ['permissions']
        })
      );

      const permissions = role?.permissions || [];
      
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

// Secure stylists endpoint
app.get('/api/stylists', authenticateDirectusUser, requirePermission('stylists:read'), async (req, res) => {
  try {
    const { location, services, rating, price_range, limit = 50, offset = 0 } = req.query;
    
    // Build query with proper filtering
    let query = req.directusClient.request(
      readItems('stylists', {
        fields: [
          'id',
          'first_name',
          'last_name',
          'bio',
          'ratings',
          'location_city',
          'location_address',
          'location_country',
          'location_latitude',
          'location_longitude',
          'cover_image',
          'badges',
          'is_featured',
          'availability',
          'social_instagram',
          'social_facebook',
          'social_whatsapp',
          'social_website',
          'booking_url',
          'profile.first_name',
          'profile.last_name',
          'profile.email',
          'profile.avatar',
          'skills.services_id.name',
          'skills.services_id.description',
          'skills.services_id.price',
          'portfolio.directus_files_id'
        ],
        limit: parseInt(limit),
        offset: parseInt(offset),
        filter: {
          status: { _eq: 'active' }
        }
      })
    );

    // Apply additional filters
    if (location) {
      query.filter.location_city = { _icontains: location };
    }
    
    if (rating) {
      query.filter.ratings = { _gte: parseInt(rating) };
    }

    const stylists = await query;
    res.json(stylists);
  } catch (error) {
    console.error('Stylists fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch stylists',
      code: 'FETCH_ERROR'
    });
  }
});

// Secure individual stylist endpoint
app.get('/api/stylists/:id', authenticateDirectusUser, requirePermission('stylists:read'), async (req, res) => {
  try {
    const { id } = req.params;

    const stylist = await req.directusClient.request(
      readItem('stylists', id, {
        fields: [
          '*',
          'profile.first_name',
          'profile.last_name',
          'profile.email',
          'profile.avatar',
          'skills.services_id.name',
          'skills.services_id.description',
          'skills.services_id.price',
          'portfolio.directus_files_id'
        ]
      })
    );

    if (!stylist) {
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
app.get('/api/user/profile', authenticateDirectusUser, async (req, res) => {
  try {
    const user = await req.directusClient.request(readMe());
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
app.patch('/api/user/profile', authenticateDirectusUser, async (req, res) => {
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

    const updatedUser = await req.directusClient.request(
      updateMe(sanitizedUpdates)
    );

    res.json(updatedUser);
  } catch (error) {
    console.error('User profile update error:', error);
    res.status(500).json({ 
      error: 'Failed to update user profile',
      code: 'UPDATE_ERROR'
    });
  }
});

// Secure file upload endpoint
app.post('/api/upload', authenticateDirectusUser, requirePermission('files:create'), async (req, res) => {
  try {
    // Handle file upload with proper validation
    // Implementation depends on your file upload strategy
    res.json({ message: 'File upload endpoint - implementation needed' });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ 
      error: 'Failed to upload file',
      code: 'UPLOAD_ERROR'
    });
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

module.exports = app;
