const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Enable CORS
app.use(cors({
  origin: ['http://localhost:8083', 'http://localhost:8081', 'http://localhost:8082'],
  credentials: true
}));

// Parse JSON bodies
app.use(express.json());

// Parse cookies
app.use(require('cookie-parser')());

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'roMpGoZoOCwObs13v0SDx1UcjEMsIo3u';

// Handle authentication endpoints
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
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
    res.cookie('directus_access_token', authData.data.access_token, {
      httpOnly: true,
      secure: false, // Set to true in production
      sameSite: 'lax',
      maxAge: 3600000 // 1 hour
    });
    
    res.cookie('directus_refresh_token', authData.data.refresh_token, {
      httpOnly: true,
      secure: false, // Set to true in production
      sameSite: 'lax',
      maxAge: 604800000 // 7 days
    });
    
    return res.status(200).json({ 
      message: 'Login successful',
      user: authData.data.user 
    });
    
  } catch (error) {
    console.error('Login error:', error);
    return res.status(400).json({ error: 'Invalid request data' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  // Clear cookies
  res.clearCookie('directus_access_token');
  res.clearCookie('directus_refresh_token');
  return res.status(200).json({ message: 'Logout successful' });
});

app.post('/api/auth/refresh', async (req, res) => {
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
    res.cookie('directus_access_token', refreshData.data.access_token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 3600000
    });
    
    res.cookie('directus_refresh_token', refreshData.data.refresh_token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 604800000
    });
    
    return res.status(200).json({ 
      message: 'Token refreshed successfully',
      user: refreshData.data.user 
    });
    
  } catch (error) {
    console.error('Refresh error:', error);
    return res.status(400).json({ error: 'Invalid request data' });
  }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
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
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    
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
});

// Handle users endpoints
app.get('/api/users/me', async (req, res) => {
  const accessToken = req.cookies?.directus_access_token;
  
  if (!accessToken) {
    return res.status(401).json({ error: 'Authentication required' });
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
});

app.post('/api/users', async (req, res) => {
  try {
    const userData = req.body;
    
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
});

// Handle generic Directus API endpoints
app.all('/api/*', async (req, res) => {
  try {
    const apiPath = req.path.replace('/api/', '');
    const directusUrl = new URL(`/${apiPath}`, DIRECTUS_URL);
    
    // Add query parameters
    Object.entries(req.query).forEach(([key, value]) => {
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
      },
      body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Directus API error:', response.status, errorText);
      return res.status(response.status).json({ error: errorText });
    }

    const data = await response.json();
    res.status(200).json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Development API server running on http://localhost:${PORT}`);
  console.log(`📡 Proxying to Directus at ${DIRECTUS_URL}`);
});
