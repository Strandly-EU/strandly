/**
 * Payout Controller
 * Handles HTTP endpoints for payout operations
 */

import { Request, Response } from 'express';
import * as directusPaymentService from '../services/directus-payment-service.js';

/**
 * Get payouts for a stylist
 * GET /api/payouts/:stylistId
 */
export async function getPayouts(req: Request, res: Response) {
  try {
    const { stylistId } = req.params;
    const { status, limit = 50, offset = 0 } = req.query;

    if (!stylistId) {
      return res.status(400).json({
        error: 'Stylist ID is required',
        code: 'STYLIST_ID_REQUIRED',
      });
    }

    const payouts = await directusPaymentService.getPayoutsByStylistId({
      stylistId: parseInt(stylistId),
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      status: status as string,
    });

    res.status(200).json({
      payouts,
      count: payouts.length,
    });
  } catch (error: any) {
    console.error('Error getting payouts:', error);
    res.status(500).json({
      error: error.message || 'Failed to get payouts',
      code: 'PAYOUTS_RETRIEVAL_FAILED',
    });
  }
}

/**
 * Get payout details
 * GET /api/payouts/details/:payoutId
 */
export async function getPayoutDetails(req: Request, res: Response) {
  try {
    const { payoutId } = req.params;

    if (!payoutId) {
      return res.status(400).json({
        error: 'Payout ID is required',
        code: 'PAYOUT_ID_REQUIRED',
      });
    }

    // Get payout from Directus
    const { readItems } = await import('@directus/sdk');
    const { directus } = await import('../services/directus-payment-service.js');

    const payouts = await directus.request(
      readItems('payouts', {
        filter: {
          id: { _eq: payoutId }
        },
        limit: 1
      })
    );

    if (!payouts || payouts.length === 0) {
      return res.status(404).json({
        error: 'Payout not found',
        code: 'PAYOUT_NOT_FOUND',
      });
    }

    res.status(200).json({
      payout: payouts[0],
    });
  } catch (error: any) {
    console.error('Error getting payout details:', error);
    res.status(500).json({
      error: error.message || 'Failed to get payout details',
      code: 'PAYOUT_DETAILS_RETRIEVAL_FAILED',
    });
  }
}

