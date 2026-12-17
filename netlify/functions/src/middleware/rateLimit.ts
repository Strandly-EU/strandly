import { Request, Response, NextFunction } from 'express';
import { verifyToken as verifyClerkToken } from '@clerk/backend';
import rateLimit from 'express-rate-limit';
import logger from '../utils/logger.js';

interface ClerkPayload {
  sub: string;
  // Add other expected JWT payload fields as needed
  [key: string]: any;
}

export async function verifyToken(token: string): Promise<ClerkPayload> {
  const clerkSecretKey = process.env.CLERK_SECRET_KEY;
  const clerkIssuer = process.env.CLERK_ISSUER || 'https://clerk.strandlyeu.com';
  const authorizedParties = [
    'https://dev.strandlyeu.com',  // From your token's azp claim
    'https://app.strandlyeu.com',
    'http://localhost:3000',
    'http://localhost:3001',
    'https://strandlyeu.com'
  ];
  
  // Log environment configuration
  console.log('\n=== Environment Configuration ===');
  console.log('NODE_ENV:', process.env.NODE_ENV);
  console.log('CLERK_ISSUER:', clerkIssuer);
  console.log('CLERK_AUTHORIZED_PARTY:', process.env.CLERK_AUTHORIZED_PARTY);
  console.log('Authorized Parties:', authorizedParties);
  console.log('CLERK_SECRET_KEY present:', !!clerkSecretKey);
  console.log('Token length:', token?.length);
  
  if (!clerkSecretKey) {
    console.error('❌ CLERK_SECRET_KEY is not configured');
    throw new Error('CLERK_SECRET_KEY is not configured');
  }

  if (!token || typeof token !== 'string') {
    console.error('❌ Token is missing or invalid');
    throw new Error('Token is missing or invalid');
  }

  try {
    console.log('\n=== Decoding token header ===');
    const header = JSON.parse(Buffer.from(token.split('.')[0], 'base64').toString());
    console.log('Token header:', header);
    
    console.log('\n=== Decoding token payload ===');
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    console.log('Token payload:', {
      iss: payload.iss,
      azp: payload.azp,
      sub: payload.sub,
      iat: payload.iat ? new Date(payload.iat * 1000).toISOString() : null,
      exp: payload.exp ? new Date(payload.exp * 1000).toISOString() : null,
      nbf: payload.nbf ? new Date(payload.nbf * 1000).toISOString() : null,
      aud: payload.aud
    });

    console.log('\n=== Verifying token with Clerk ===');
    console.log('Using Clerk Issuer:', clerkIssuer);
    console.log('Authorized Parties:', authorizedParties);
    
    // Verify the token with Clerk
    const verifiedPayload = await verifyClerkToken(token, {
      secretKey: clerkSecretKey,
      // The verifyClerkToken function from @clerk/backend doesn't accept issuer or authorizedParties directly
      // Instead, these are validated against the token claims
    });
    
    // Manually validate the issuer and authorized party
    console.log('\n=== Validating token claims ===');
    console.log('Token issuer:', verifiedPayload.iss);
    console.log('Token authorized party (azp):', verifiedPayload.azp);
    
    // Check if the token was issued by the expected issuer
    if (verifiedPayload.iss !== clerkIssuer) {
      throw new Error(`Token issuer '${verifiedPayload.iss}' does not match expected '${clerkIssuer}'`);
    }
    
    // Check if the token is from an authorized party
    if (verifiedPayload.azp && !authorizedParties.includes(verifiedPayload.azp)) {
      throw new Error(`Unauthorized party: '${verifiedPayload.azp}'. Allowed: ${authorizedParties.join(', ')}`);
    }

    console.log('\n✅ Token verified successfully');
    console.log('User ID:', verifiedPayload.sub);
    console.log('Session ID:', verifiedPayload.sid);
    
    return verifiedPayload as ClerkPayload;
    
  } catch (error) {
    console.error('\n❌ Token verification failed');
    
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      
      // Add more specific error handling based on error type
      if (error.name === 'JsonWebTokenError') {
        console.error('JWT Error - The token is malformed or invalid');
      } else if (error.name === 'TokenExpiredError') {
        console.error('Token has expired');
      } else if (error.name === 'NotBeforeError') {
        console.error('Token is not yet valid');
      }
      
      console.error('\nStack trace:');
      console.error(error.stack);
    } else {
      console.error('Unknown error:', error);
    }
    
    throw new Error('Token verification failed. Check server logs for details.');
  }
}

// GDPR-specific rate limiting
const gdprRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: 'Too many GDPR requests from this IP, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false,
});

// Extend the Express Request type to include user information
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export { gdprRateLimit };

export async function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  logger.info('Auth header received', { 
    hasHeader: !!authHeader,
    method: req.method,
    path: req.path 
  });

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn('Invalid or missing authorization header');
    return res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Missing or invalid authorization token' 
    });
  }

  const token = authHeader.split(' ')[1];
  
  if (!token) {
    logger.warn('No token provided after Bearer');
    return res.status(401).json({ 
      error: 'Unauthorized',
      message: 'No token provided after Bearer' 
    });
  }

  try {
    const payload = await verifyToken(token);
    // Attach user ID to the request for use in route handlers
    req.userId = payload.sub; // sub is the user ID in JWT
    logger.info('Token verified successfully', { userId: req.userId });
    next();
  } catch (error) {
    logger.error('Token verification failed', { error });
    res.status(403).json({ error: 'Invalid or expired token' });
  }
}
