# Stripe Connect Marketplace Payments - Setup Guide

## Overview

This implementation adds Stripe Connect marketplace payments to Strandly, enabling:
- **10% platform commission** on all bookings
- **90% immediate payouts** to stylists
- **Proportional refunds** that reverse transfers and commission proportionally
- **Stylist dashboard** for Connect account onboarding

## Environment Variables

Add these to your `.env` file:

```env
# Stripe Connect Configuration
STRIPE_SECRET_KEY=sk_live_xxx  # Your Stripe secret key
STRIPE_PUBLISHABLE_KEY=pk_live_xxx  # Your Stripe publishable key
STRIPE_WEBHOOK_SECRET=whsec_xxx  # Webhook signing secret
STRIPE_COMMISSION_PERCENTAGE=10  # Platform commission (10%)

# Frontend URL (for onboarding redirects)
FRONTEND_URL=https://strandlyeu.com  # or http://localhost:5173 for dev

# Directus Configuration (if not already set)
DIRECTUS_URL=https://api.strandlyeu.com
DIRECTUS_ADMIN_TOKEN=your_admin_token
```

## Database Setup

Run the schema update script to create the necessary collections:

```bash
cd server
node update-connect-schema.js
```

This creates:
- `stripe_connect_accounts` collection
- `payouts` collection
- Extends `bookings` with commission/payout fields

## API Routes Registration

You need to register the Connect and payout routes in your Express server. Add these to your main server file:

```typescript
import connectRoutes from './api/routes/connect-routes.js';
import payoutRoutes from './api/routes/payout-routes.js';

// Register Connect routes
app.use('/api/connect', connectRoutes);

// Register Payout routes  
app.use('/api/payouts', payoutRoutes);
```

Or if you're using a routes file, add:

```typescript
// server/api/routes/index.ts or similar
import connectRoutes from './connect-routes.js';
import payoutRoutes from './payout-routes.js';

export { connectRoutes, payoutRoutes };
```

## Payout Routes

Create `server/api/routes/payout-routes.ts`:

```typescript
import express, { Router } from 'express';
import * as payoutController from '../stripe/payout-controller.js';

const router: Router = express.Router();

router.get('/:stylistId', payoutController.getPayouts);
router.get('/details/:payoutId', payoutController.getPayoutDetails);

export default router;
```

## Stripe Dashboard Setup

1. **Enable Connect** in your Stripe Dashboard
2. **Create a Connect application** (Express accounts)
3. **Set up webhooks** for Connect events:
   - `account.updated`
   - `transfer.created`
   - `transfer.failed`
   - `transfer.reversed`
4. **Configure webhook endpoint**: `https://your-api.com/api/webhooks/stripe`

## Testing

### Test Mode

Use Stripe test mode keys:
- `STRIPE_SECRET_KEY=sk_test_xxx`
- `STRIPE_PUBLISHABLE_KEY=pk_test_xxx`

### Test Flow

1. Stylist creates Connect account via dashboard
2. Complete Stripe onboarding (test mode)
3. Create a test booking with payment
4. Verify:
   - Payment succeeds
   - 90% transferred to stylist account
   - 10% commission retained
   - Payout record created
5. Test refund:
   - Request partial refund
   - Verify proportional transfer reversal
   - Verify proportional commission refund

## Key Files

### Backend
- `server/api/stripe/stripe-connect-service.ts` - Connect operations
- `server/api/stripe/connect-controller.ts` - Connect API endpoints
- `server/api/stripe/payout-controller.ts` - Payout API endpoints
- `server/api/webhooks/stripe-webhook.ts` - Updated with Connect logic
- `server/api/directus/directus-payment-service.ts` - Extended with Connect functions

### Frontend
- `src/hooks/useStripeConnect.ts` - Connect operations hook
- `src/hooks/usePayouts.ts` - Payouts hook
- `src/pages/dashboard/ConnectOnboarding.tsx` - Onboarding page
- `src/pages/dashboard/PayoutHistory.tsx` - Payout history page

### Database
- `update-connect-schema.js` - Schema update script

## Commission Calculation

- **Platform Commission**: 10% of booking total
- **Stylist Payout**: 90% of booking total
- **Immediate Transfer**: Transfers happen automatically when payment succeeds

## Refund Handling

Refunds are proportional:
- If 50% refund requested:
  - Client gets 50% back
  - Stylist transfer reversed by 50%
  - Platform commission refunded by 50%

## Next Steps

1. Run database schema update
2. Add environment variables
3. Register API routes
4. Test in Stripe test mode
5. Enable in production

