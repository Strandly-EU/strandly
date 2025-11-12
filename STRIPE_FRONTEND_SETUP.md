# Stripe Frontend Setup - Quick Reference

## 🚀 Quick Setup Checklist

### 1. Environment Variables (Sliplane Dashboard)

Add these environment variables in your Sliplane dashboard:

```env
# Stripe Publishable Key (Frontend)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_... or pk_live_...

# Stripe Server URL (Backend API)
VITE_STRIPE_SERVER_URL=https://stripe-server.sliplane.app
```

### 2. Get Stripe Keys

1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to **Developers → API keys**
3. Copy the **Publishable key** (starts with `pk_test_` or `pk_live_`)
4. Add it to Sliplane environment variables

### 3. Verify Configuration

The configuration is already set up in:
- ✅ `vite.config.ts` - Environment variables loaded
- ✅ `src/lib/stripe/config.ts` - Stripe configuration
- ✅ `src/lib/stripe-server-client.ts` - API client
- ✅ `src/hooks/useBookings.ts` - Booking with payment
- ✅ `src/pages/BookingCheckout.tsx` - Checkout page
- ✅ `src/components/payment/CheckoutForm.tsx` - Payment form

---

## 📋 Payment Flow

### Step 1: Create Booking with Payment Intent

```typescript
// In useBookings.ts
const result = await createBookingWithPayment(
  bookingData,
  user,
  getToken
);

// Returns:
// {
//   booking: Booking,
//   clientSecret: string,
//   paymentIntentId: string
// }
```

### Step 2: Display Checkout Form

```typescript
// In BookingCheckout.tsx
<Elements stripe={stripePromise} options={{ clientSecret }}>
  <CheckoutForm
    clientSecret={clientSecret}
    amount={bookingData.totalAmount}
    onSuccess={handlePaymentSuccess}
    onError={handlePaymentError}
  />
</Elements>
```

### Step 3: Process Payment

The `CheckoutForm` component handles payment processing automatically when the user submits the form.

### Step 4: Redirect to Success Page

After successful payment, the user is redirected to `/booking/success?booking_id={id}&payment_intent={id}`.

---

## 🔧 API Client Usage

### Create Payment Intent

```typescript
import { createPaymentIntent } from '@/lib/stripe-server-client';

const result = await createPaymentIntent(
  {
    bookingId: 1,
    amount: 100.00,
    currency: 'eur',
    customerEmail: 'user@example.com',
    customerName: 'User Name',
    userId: 'user_xxx',
    metadata: {
      bookingId: '1',
      userId: 'user_xxx',
      stylistId: '1',
    },
  },
  token // Clerk JWT token
);
```

### Get Payment Status

```typescript
import { getPaymentStatus } from '@/lib/stripe-server-client';

const status = await getPaymentStatus(
  'pi_xxx',
  token
);
```

### Create Refund

```typescript
import { createRefund } from '@/lib/stripe-server-client';

const refund = await createRefund(
  {
    paymentIntentId: 'pi_xxx',
    amount: 50.00, // Optional: partial refund
    reason: 'requested_by_customer',
  },
  token
);
```

---

## 🧪 Testing

### Test Cards

Use these test cards in Stripe test mode:

- **Success**: `4242 4242 4242 4242`
- **Decline**: `4000 0000 0000 0002`
- **3D Secure**: `4000 0025 0000 3155`
- **Insufficient Funds**: `4000 0000 0000 9995`

### Test Flow

1. Create a booking in the app
2. Navigate to checkout (`/booking/checkout`)
3. Use test card: `4242 4242 4242 4242`
4. Expiry: Any future date (e.g., `12/25`)
5. CVC: Any 3 digits (e.g., `123`)
6. Complete payment
7. Verify success page (`/booking/success`)

---

## 🔍 Troubleshooting

### Payment Intent Creation Fails

**Error**: `Failed to create payment intent`

**Solutions**:
1. Check Clerk authentication token
2. Verify Stripe server URL is correct
3. Check network connectivity
4. Review server logs in Sliplane
5. Verify environment variables are set

### Payment Processing Fails

**Error**: `Payment failed`

**Solutions**:
1. Check Stripe test mode is enabled
2. Verify test card number is correct
3. Check card expiry date
4. Review Stripe Dashboard for errors
5. Check browser console for error messages

### Stripe Elements Not Loading

**Error**: `Stripe is not loaded`

**Solutions**:
1. Check `VITE_STRIPE_PUBLISHABLE_KEY` is set
2. Verify key starts with `pk_test_` or `pk_live_`
3. Check network connectivity
4. Verify Stripe.js is loaded correctly
5. Check browser console for errors

---

## 📊 Monitoring

### Check Payment Status

```typescript
// Poll payment status if needed
const checkPaymentStatus = async () => {
  const status = await getPaymentStatus(paymentIntentId, token);
  
  if (status.status === 'succeeded') {
    // Payment successful
  } else if (status.status === 'requires_action') {
    // 3D Secure required
  } else if (status.status === 'requires_payment_method') {
    // Payment failed, retry needed
  }
};
```

### Verify Webhook Processing

1. Check Stripe Dashboard → Webhooks → Events
2. Verify `payment_intent.succeeded` event processed
3. Check Directus → Bookings → Payment status
4. Verify transfer created (90% to stylist)
5. Check commission calculated (10%)

---

## 🎨 Customization

### Stripe Elements Appearance

Customize the Stripe Elements appearance in `src/lib/stripe/config.ts`:

```typescript
appearance: {
  theme: 'flat',
  variables: {
    colorPrimary: '#6B3F1D',      // Strandly brown
    colorBackground: '#e7cfb1',   // Warm beige
    colorText: '#1a0f0a',         // Cocoa brown
    fontFamily: 'Open Sans, system-ui, sans-serif',
    borderRadius: '12px',
  },
}
```

### Payment Methods

Enable/disable payment methods in `src/lib/stripe/config.ts`:

```typescript
paymentMethodTypes: ['card', 'sepa_debit', 'ideal'],
```

---

## ✅ Verification Checklist

### Environment Variables
- [ ] `VITE_STRIPE_PUBLISHABLE_KEY` set in Sliplane
- [ ] `VITE_STRIPE_SERVER_URL` set in Sliplane
- [ ] Stripe server is running and accessible

### Configuration
- [ ] `vite.config.ts` includes Stripe environment variables
- [ ] `src/lib/stripe/config.ts` configured correctly
- [ ] `src/lib/stripe-server-client.ts` uses correct server URL

### Payment Flow
- [ ] Booking creation works
- [ ] Payment intent creation works
- [ ] Checkout form displays correctly
- [ ] Payment processing works
- [ ] Success page displays correctly

### Testing
- [ ] Test payment with test card works
- [ ] Error handling works
- [ ] Webhook processing works
- [ ] Commission calculation correct (10%)
- [ ] Stylist payout works (90%)

---

## 🚀 Deployment

### Pre-Deployment

1. Set environment variables in Sliplane
2. Verify Stripe keys are correct
3. Test payment flow locally
4. Verify webhook endpoint is configured

### Deployment

1. Deploy frontend to Sliplane
2. Verify environment variables are loaded
3. Test payment flow in production
4. Monitor error logs
5. Check payment processing

### Post-Deployment

1. Test payment with test card
2. Verify webhook processing
3. Check booking status updates
4. Monitor error logs
5. Test refund flow

---

## 📚 Additional Resources

- [Full Integration Guide](./FRONTEND_INTEGRATION_GUIDE.md)
- [Stripe Server Implementation](../stripe-server/STRIPE_MARKETPLACE_IMPLEMENTATION.md)
- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Connect Documentation](https://stripe.com/docs/connect)
- [Stripe Elements Documentation](https://stripe.com/docs/stripe-js/react)

---

## 🎉 Ready to Go!

The frontend is fully integrated with the Stripe Server backend. Just add the environment variables and you're ready to accept payments!

**Next Steps**:
1. Add `VITE_STRIPE_PUBLISHABLE_KEY` to Sliplane
2. Add `VITE_STRIPE_SERVER_URL` to Sliplane
3. Test payment flow with test card
4. Deploy to production
5. Monitor payment processing

---

**Last Updated**: 2025-11-12
**Version**: 1.0.0

