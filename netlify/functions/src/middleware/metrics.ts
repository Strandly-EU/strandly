/**
 * Metrics Middleware
 * Tracks API request metrics and response times
 */

import { Request, Response, NextFunction } from 'express';
import { trackApiRequest, trackError } from '../services/metrics-service.js';
import { logAccess } from '../utils/logger.js';

/**
 * Track API request metrics
 */
export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();
  
  // Track request
  const originalSend = res.send;
  res.send = function(body: any) {
    const responseTime = Date.now() - startTime;
    const success = res.statusCode >= 200 && res.statusCode < 400;
    
    // Track API request (this already tracks success/failure)
    trackApiRequest(success, responseTime);
    
    // Log access
    logAccess(
      `${req.method} ${req.path}`,
      {
        user: (req as any).user,
        ip: req.ip || req.socket.remoteAddress,
        method: req.method,
        path: req.path,
      },
      success ? 'success' : 'failure',
      {
        statusCode: res.statusCode,
        responseTime: `${responseTime}ms`,
      }
    );
    
    // Set response time header
    res.setHeader('X-Response-Time', `${responseTime}ms`);
    
    return originalSend.call(this, body);
  };
  
  next();
}

/**
 * Error tracking middleware
 */
export function errorTrackingMiddleware(
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Track error
  trackError(error, {
    type: 'api_error',
    action: `${req.method} ${req.path}`,
    userId: (req as any).user?.id,
  });
  
  next(error);
}

