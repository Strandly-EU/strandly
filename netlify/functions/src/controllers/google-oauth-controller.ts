import { Request, Response } from 'express';
import { getAuthUrl as getAuthUrlFromService, handleOAuthCallback } from '../services/google-oauth-service.js';

/**
 * GET /api/google/oauth/url
 * query: profileId (number), returnTo (string)
 */
export function getAuthUrl(req: Request, res: Response) {
  const { profileId, returnTo = '/' } = req.query;
  if (!profileId) return res.status(400).json({ error: 'profileId required' });
  const stateObj = { profileId, returnTo };
  const url = getAuthUrlFromService(String(profileId), Buffer.from(JSON.stringify(stateObj)).toString('base64url'));
  res.json({ url });
}

/**
 * GET /api/google/oauth/callback?code=...&state=...
 */
export async function oauthCallback(req: Request, res: Response) {
  const { code, state } = req.query;
  if (!code || !state) return res.status(400).send('Missing code or state');
  const decoded = JSON.parse(Buffer.from(state as string, 'base64url').toString());
  const profileId = parseInt(decoded.profileId, 10);
  const returnTo = decoded.returnTo || '/';
  try {
    await handleOAuthCallback({ code: code as string, profileId });
    res.redirect(returnTo);
  } catch (err: any) {
    res.status(500).send(`OAuth error: ${err.message}`);
  }
}
