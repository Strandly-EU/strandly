const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000', 'https://strandly.netlify.app'],
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// JWT secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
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
      return res.status(401).json({ error: 'Invalid token or user not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired token' });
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
        return res.status(403).json({ error: 'Role not found' });
      }

      const permissions = role.permissions || [];
      
      if (!permissions.includes('*') && !permissions.includes(permission)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      next();
    } catch (error) {
      return res.status(500).json({ error: 'Permission check failed' });
    }
  };
};

// Role checking middleware
const requireRole = (roles) => {
  return async (req, res, next) => {
    try {
      const { data: role, error } = await supabase
        .from('user_roles')
        .select('role_name')
        .eq('id', req.user.role_id)
        .single();

      if (error || !role) {
        return res.status(403).json({ error: 'Role not found' });
      }

      if (!roles.includes(role.role_name)) {
        return res.status(403).json({ error: 'Insufficient role permissions' });
      }

      next();
    } catch (error) {
      return res.status(500).json({ error: 'Role check failed' });
    }
  };
};

// Validate user session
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

// Create new session
app.post('/api/auth/session', async (req, res) => {
  try {
    const { clerkUserId } = req.body;

    if (!clerkUserId) {
      return res.status(400).json({ error: 'Clerk user ID required' });
    }

    // Check if user exists
    const { data: existingUser, error: userError } = await supabase
      .from('directus_users')
      .select('id, clerk_user_id')
      .eq('clerk_user_id', clerkUserId)
      .single();

    if (userError || !existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Create new session
    const sessionToken = jwt.sign(
      { 
        userId: existingUser.id,
        clerkUserId: clerkUserId,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Store session
    await supabase
      .from('user_sessions')
      .insert({
        user_id: existingUser.id,
        clerk_user_id: clerkUserId,
        session_token: sessionToken,
        expires_at: new Date(Date.now() + SESSION_DURATION).toISOString(),
        ip_address: req.ip,
        user_agent: req.get('User-Agent'),
      });

    // Get full user data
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
      .eq('id', existingUser.id)
      .single();

    if (error || !user) {
      return res.status(500).json({ error: 'Failed to fetch user data' });
    }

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
    console.error('Session creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout
app.post('/api/auth/logout', authenticateToken, async (req, res) => {
  try {
    // Invalidate session
    await supabase
      .from('user_sessions')
      .update({ is_active: false })
      .eq('user_id', req.user.id)
      .eq('session_token', req.headers.authorization.split(' ')[1]);

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Secure stylists endpoint
app.get('/api/stylists', authenticateToken, requirePermission('stylists:read'), async (req, res) => {
  try {
    const { location, services, rating, price_range } = req.query;
    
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
          id,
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
      .eq('status', 'published');

    // Apply filters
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
    res.status(500).json({ error: 'Failed to fetch stylists' });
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
          id,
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
      return res.status(404).json({ error: 'Stylist not found' });
    }

    res.json(stylist);
  } catch (error) {
    console.error('Stylist fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch stylist' });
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
    res.status(500).json({ error: 'Failed to fetch user profile' });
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
    res.status(500).json({ error: 'Failed to update user profile' });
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
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

module.exports = app;
