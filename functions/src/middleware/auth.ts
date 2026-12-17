/**
 * Authentication & Authorization Middleware
 * 
 * SOC2 Compliance: CC6.1 - Logical and physical access controls
 * Ensures only authenticated and authorized users can access endpoints
 */

import { Request, Response, NextFunction } from 'express';
import { logAccess, logger } from '../utils/logger.js';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email?: string;
        role?: string;
        [key: string]: any;
      };
      userId?: string;
    }
  }
}

/**
 * Verify Clerk JWT token from Authorization header
 * SOC2 Compliance: CC6.1 - Logical and physical access controls
 */
import { createClerkClient, verifyToken as clerkVerifyToken } from '@clerk/backend';

if (!process.env.CLERK_SECRET_KEY) {
  throw new Error('CRITICAL: CLERK_SECRET_KEY is not defined in the environment.');
}

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

async function verifyToken(token: string): Promise<any> {
  try {
    const claims = await clerkVerifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY });
    if (!claims || !claims.sub) {
      throw new Error('User not authenticated');
    }
    return {
      id: claims.sub,
      email: claims.email,
      role: claims.role || 'user',
      sessionId: claims.sid,
    };
  } catch (error: any) {
    logger.warn('Clerk token verification failed. Original error:', error);
    // Include original error message for debugging
    throw new Error(`Invalid or expired token: ${error.message}`);
  }
}
/**
 * Authenticate request using JWT token
 */
export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    logger.info('Auth header received', { authHeader });

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logAccess('authenticate', req, 'failure', { reason: 'No token provided' });
      return res.status(401).json({
        error: 'Unauthorized',
        code: 'AUTHENTICATION_REQUIRED',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      logAccess('authenticate', req, 'failure', { reason: 'Invalid token format' });
      return res.status(401).json({
        error: 'Unauthorized',
        code: 'AUTHENTICATION_REQUIRED',
      });
    }

    const user = await verifyToken(token);
    req.user = user;
    req.userId = user.id;

    logAccess('authenticate', req, 'success');
    next();
  } catch (error: any) {
    console.error('CRITICAL_AUTH_FAILURE: Authentication failed in authenticateToken', {
      path: req.path,
      reason: error.message,
      hasAuthHeader: !!req.headers.authorization,
      tokenSnippet: req.headers.authorization?.slice(7, 20) + '...'
    });
    return res.status(403).json({
      error: 'Invalid or expired token',
      code: 'AUTHENTICATION_FAILED',
      // --- TEMPORARY DEBUGGING ---
      debug_reason: error.message,
      // ---------------------------
    });
  }
}

/**
 * Authorize user based on role
 */
export function authorizeRole(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      logAccess('authorize', req, 'failure', { reason: 'No user in request' });
      return res.status(401).json({
        error: 'Unauthorized',
        code: 'AUTHENTICATION_REQUIRED',
      });
    }

    const userRole = req.user.role || 'user';

    if (!allowedRoles.includes(userRole)) {
      logAccess('authorize', req, 'failure', {
        reason: 'Insufficient permissions',
        userRole,
        requiredRoles: allowedRoles,
      });
      return res.status(403).json({
        error: 'Forbidden',
        code: 'INSUFFICIENT_PERMISSIONS',
      });
    }

    logAccess('authorize', req, 'success', { role: userRole });
    next();
  };
}

/**
 * Optional authentication (doesn't fail if no token)
 * Useful for endpoints that work for both authenticated and anonymous users
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      if (token) {
        const user = await verifyToken(token);
        req.user = user;
      }
    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
}
