/**
 * GDPR Routes
 * Express routes for GDPR compliance endpoints
 * 
 * GDPR Compliance: Articles 17 (Right to erasure) and 20 (Right to data portability)
 */

import express, { Router } from 'express';
import * as gdprController from '../controllers/gdpr-controller.js';
import { authenticateToken } from '../middleware/auth.js';
import { gdprRateLimit } from '../middleware/rateLimit.js';
import { validateUserId } from '../middleware/validation.js';

const router: Router = express.Router();

/**
 * GDPR Routes
 * Note: All GDPR routes require authentication and have strict rate limiting
 */

// Delete user data (GDPR Article 17 - Right to erasure)
router.delete(
  '/data/:userId',
  authenticateToken,
  gdprRateLimit,
  validateUserId,
  gdprController.deleteUserData
);

// Export user data (GDPR Article 20 - Right to data portability)
router.get(
  '/data/:userId/export',
  authenticateToken,
  gdprRateLimit,
  validateUserId,
  gdprController.exportUserData
);

// Anonymize user data (for data retention compliance)
// Note: Admin only
router.post(
  '/data/:userId/anonymize',
  authenticateToken,
  gdprRateLimit,
  validateUserId,
  gdprController.anonymizeUserData
);

export { router as gdprRoutes };

