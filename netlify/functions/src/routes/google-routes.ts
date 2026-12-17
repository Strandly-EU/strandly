import { Router } from 'express';
import { getAuthUrl, oauthCallback } from '../controllers/google-oauth-controller.js';

const router = Router();

router.get('/oauth/url', getAuthUrl);
router.get('/oauth/callback', oauthCallback);

export { router as googleRoutes };
