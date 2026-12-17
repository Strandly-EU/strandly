/**
 * Auth Middleware
 * 
 * SOC2 Compliance: CC7.3 - Input validation
 * Handles authentication and token verification
 */

import { Request, Response, NextFunction } from 'express';
import { verifyToken as verifyClerkToken } from '@clerk/backend';
import logger from '../utils/logger.js';

const clerkSecretKey = process.env.CLERK_SECRET_KEY || '';

/**
 * Verify Clerk token and extract user info
 */
interface ClerkPayload {
  sub: string;
  [key: string]: any;
}

/**
 * Validate that the user ID in the request parameters matches the authenticated user
 */
export const validateUserId = (req: Request, res: Response, next: NextFunction) => {
  const { userId } = req.params;
  const authUserId = req.userId; // Set by authenticateToken middleware

  logger.info('Validating user ID', { 
    paramUserId: userId, 
    authUserId,
    path: req.path 
  });

  if (!userId || !authUserId) {
    logger.warn('Missing user ID in request or authentication');
    return res.status(400).json({ 
      error: 'User ID is required',
      code: 'missing_user_id'
    });
  }

  if (userId !== authUserId) {
    logger.warn('User ID mismatch', { 
      paramUserId: userId, 
      authUserId 
    });
    return res.status(403).json({ 
      error: 'Not authorized to access this resource',
      code: 'forbidden'
    });
  }

  next();
};

export async function verifyToken(token: string): Promise<ClerkPayload> {
  if (!clerkSecretKey) {
    throw new Error('CLERK_SECRET_KEY is not configured');
  }

  try {
    const payload = await verifyClerkToken(token, {
      secretKey: clerkSecretKey,
      // Optional: Add issuer if you want to verify it
      // issuer: process.env.CLERK_ISSUER
    });
    
    return payload as ClerkPayload;
  } catch (error) {
    logger.error('Token verification failed', { error });
    throw new Error('Invalid token');
  }
}

/**
 * Authentication middleware to verify token
 */
export async function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  logger.info('Auth header received', { authHeader });

  if (!authHeader) {
    return res.status(403).json({ error: 'No authorization header provided' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(403).json({ error: 'No token provided' });
  }

  try {
    const { userId } = await verifyToken(token);
    (req as any).userId = userId;
    next();
  } catch (error) {
    logger.error('Token verification failed', { error });
    res.status(403).json({ error: 'Invalid token' });
  }
}
