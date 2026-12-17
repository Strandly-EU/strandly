/**
 * GDPR Controller
 * Handles GDPR compliance endpoints: data deletion and data export
 * 
 * GDPR Compliance: Articles 17 (Right to erasure) and 20 (Right to data portability)
 */

import { Request, Response } from 'express';
import * as gdprService from '../services/gdpr-service.js';
import { logger, logError, logAccess } from '../utils/logger.js';
import crypto from 'crypto';

// Hash function for anonymizing IDs in logs
function hashId(id: string | number): string {
  return crypto.createHash('sha256').update(String(id)).digest('hex').substring(0, 16);
}

// Generate request ID for tracking
function getRequestId(req: Request): string {
  return (req as any).id || crypto.randomUUID();
}

/**
 * Delete user data (GDPR Article 17 - Right to erasure)
 * DELETE /api/gdpr/data/:userId
 */
export async function deleteUserData(req: Request, res: Response) {
  const { userId } = req.params;
  const requestId = getRequestId(req);
  
  try {
    if (!userId) {
      return res.status(400).json({
        error: 'User ID is required',
        code: 'USER_ID_REQUIRED',
        requestId,
      });
    }

    // Verify user can only delete their own data (unless admin)
    const requestingUserId = req.user?.id;
    if (requestingUserId !== userId && req.user?.role !== 'admin') {
      logAccess('deleteUserData', req, 'failure', { 
        reason: 'Unauthorized: Cannot delete other user data',
        targetUserId: hashId(userId),
      });
      return res.status(403).json({
        error: 'Forbidden: You can only delete your own data',
        code: 'UNAUTHORIZED_DELETION',
        requestId,
      });
    }

    // Delete user data
    const deletionResult = await gdprService.deleteUserData(userId);

    logger.info('User data deleted', {
      userId: hashId(userId),
      deletedRecords: deletionResult.deletedRecords,
      timestamp: new Date().toISOString(),
      requestId,
      requestedBy: requestingUserId ? hashId(requestingUserId) : undefined,
    });

    logAccess('deleteUserData', req, 'success', { requestId });

    res.status(200).json({
      success: true,
      message: 'User data deleted successfully',
      deletedRecords: deletionResult.deletedRecords,
      requestId,
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'deleteUserData',
      userId: userId ? hashId(userId) : undefined,
      requestId,
    });

    logAccess('deleteUserData', req, 'failure', { requestId });

    res.status(500).json({
      error: 'Failed to delete user data. Please try again.',
      code: 'DATA_DELETION_FAILED',
      requestId,
    });
  }
}

/**
 * Export user data (GDPR Article 20 - Right to data portability)
 * GET /api/gdpr/data/:userId/export
 */
export async function exportUserData(req: Request, res: Response) {
  const { userId } = req.params;
  const requestId = getRequestId(req);
  
  try {
    if (!userId) {
      return res.status(400).json({
        error: 'User ID is required',
        code: 'USER_ID_REQUIRED',
        requestId,
      });
    }

    // Verify user can only export their own data (unless admin)
    const requestingUserId = req.user?.id;
    if (requestingUserId !== userId && req.user?.role !== 'admin') {
      logAccess('exportUserData', req, 'failure', {
        reason: 'Unauthorized: Cannot export other user data',
        targetUserId: hashId(userId),
      });
      return res.status(403).json({
        error: 'Forbidden: You can only export your own data',
        code: 'UNAUTHORIZED_EXPORT',
        requestId,
      });
    }

    // Export user data
    const exportData = await gdprService.exportUserData(userId);

    logger.info('User data exported', {
      userId: hashId(userId),
      recordCount: exportData.recordCount,
      timestamp: new Date().toISOString(),
      requestId,
      requestedBy: requestingUserId ? hashId(requestingUserId) : undefined,
    });

    logAccess('exportUserData', req, 'success', { requestId });

    // Return JSON data
    res.status(200).json({
      success: true,
      data: exportData,
      exportedAt: new Date().toISOString(),
      requestId,
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'exportUserData',
      userId: userId ? hashId(userId) : undefined,
      requestId,
    });

    logAccess('exportUserData', req, 'failure', { requestId });

    res.status(500).json({
      error: 'Failed to export user data. Please try again.',
      code: 'DATA_EXPORT_FAILED',
      requestId,
    });
  }
}

/**
 * Anonymize user data (for data retention compliance)
 * POST /api/gdpr/data/:userId/anonymize
 */
export async function anonymizeUserData(req: Request, res: Response) {
  const { userId } = req.params;
  const requestId = getRequestId(req);
  
  try {
    if (!userId) {
      return res.status(400).json({
        error: 'User ID is required',
        code: 'USER_ID_REQUIRED',
        requestId,
      });
    }

    // Only admins can anonymize data
    if (req.user?.role !== 'admin') {
      logAccess('anonymizeUserData', req, 'failure', {
        reason: 'Unauthorized: Admin access required',
      });
      return res.status(403).json({
        error: 'Forbidden: Admin access required',
        code: 'UNAUTHORIZED_ANONYMIZATION',
        requestId,
      });
    }

    // Anonymize user data
    const anonymizationResult = await gdprService.anonymizeUserData(userId);

    logger.info('User data anonymized', {
      userId: hashId(userId),
      anonymizedRecords: anonymizationResult.anonymizedRecords,
      timestamp: new Date().toISOString(),
      requestId,
      requestedBy: req.user?.id ? hashId(req.user.id) : undefined,
    });

    logAccess('anonymizeUserData', req, 'success', { requestId });

    res.status(200).json({
      success: true,
      message: 'User data anonymized successfully',
      anonymizedRecords: anonymizationResult.anonymizedRecords,
      requestId,
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'anonymizeUserData',
      userId: userId ? hashId(userId) : undefined,
      requestId,
    });

    logAccess('anonymizeUserData', req, 'failure', { requestId });

    res.status(500).json({
      error: 'Failed to anonymize user data. Please try again.',
      code: 'DATA_ANONYMIZATION_FAILED',
      requestId,
    });
  }
}

