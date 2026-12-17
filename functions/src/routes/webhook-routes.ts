import { Router, Request, Response, NextFunction } from 'express';
import { handleWebhook } from '../controllers/webhook-controller.js';

// Extend the Express Request type to include rawBody
declare global {
  namespace Express {
    interface Request {
      rawBody?: string;
    }
  }
}

const router = Router();

// Stripe webhook needs raw body for signature verification
router.post(
  '/webhook',
  // Middleware to capture raw body
  (req: Request, res: Response, next: NextFunction) => {
    req.setEncoding('utf8');
    let data = '';
    
    req.on('data', (chunk: string) => {
      data += chunk;
    });
    
    req.on('end', () => {
      req.rawBody = data;
      next();
    });
    
    req.on('error', (error: Error) => {
      console.error('Error parsing request body:', error);
      res.status(500).json({ error: 'Error parsing request body' });
    });
  },
  // Handle the webhook
  handleWebhook
);

export { router as webhookRoutes };
