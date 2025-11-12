# 📋 Phase 5: Booking Flow Integration Guide

## Overview

This guide explains how to integrate the completed Stripe payment system with your existing booking flow. The payment system is ready - now we just need to connect it to the booking creation process.

---

## 🎯 Integration Points

### 1. Update Booking Creation Flow

**Current Flow:**
```
Select Services → Choose Date/Time → Confirm Booking → ✅ Done
```

**New Flow:**
```
Select Services → Choose Date/Time → Payment → Confirm Booking → ✅ Done
```

### 2. Files to Modify

```
src/hooks/useBookings.ts              # Add payment integration
src/components/booking/*               # Add payment step
src/pages/*                           # Connect to payment pages
```

---

## 🔧 Step-by-Step Integration

### Step 1: Add Stripe Provider to App

**File:** `src/App.tsx` or `src/main.tsx`

```tsx
import { StripeProvider } from '@/providers/StripeProvider';

function App() {
  return (
    <StripeProvider>
      {/* Your existing app */}
    </StripeProvider>
  );
}
```

### Step 2: Add Payment Routes

**File:** `src/App.tsx` (or your router config)

```tsx
import { PaymentSuccess } from '@/pages/PaymentSuccess';
import { PaymentCancelled } from '@/pages/PaymentCancelled';

// Add these routes
<Route path="/booking/success" element={<PaymentSuccess />} />
<Route path="/booking/cancel" element={<PaymentCancelled />} />
```

### Step 3: Extend useBookings Hook

**File:** `src/hooks/useBookings.ts`

Add this new function to create booking with payment:

```typescript
import { useCreatePaymentIntent } from './usePayment';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';

/**
 * Create booking with payment intent
 */
export function useCreateBookingWithPayment() {
  const { mutateAsync: createBooking } = useCreateBooking();
  const { mutateAsync: createPaymentIntent } = useCreatePaymentIntent();
  const { user } = useUser();

  return useMutation({
    mutationFn: async (bookingData: CreateBookingData) => {
      // 1. Create booking in "pending_payment" status
      const booking = await createBooking({
        ...bookingData,
        status: 'pending_payment',
      });

      // 2. Create payment intent
      const paymentIntent = await createPaymentIntent({
        bookingId: booking.id,
        amount: bookingData.totalAmount,
        currency: 'eur',
        customerEmail: user?.emailAddresses[0]?.emailAddress,
        customerName: user?.fullName,
        userId: user?.id,
        savePaymentMethod: true,
        metadata: {
          bookingId: booking.id.toString(),
          userId: user?.id || '',
        },
      });

      return {
        booking,
        clientSecret: paymentIntent.clientSecret,
        paymentIntentId: paymentIntent.paymentIntentId,
      };
    },
  });
}
```

### Step 4: Create Booking Checkout Page

**File:** `src/pages/BookingCheckout.tsx`

```tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { CheckoutForm } from '@/components/payment/CheckoutForm';
import { PaymentSummary } from '@/components/payment/PaymentSummary';
import { stripeConfig } from '@/lib/stripe/config';

const stripePromise = loadStripe(stripeConfig.publishableKey);

export const BookingCheckout: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Get booking and payment data from URL or state
  const bookingId = searchParams.get('booking_id');
  const clientSecret = searchParams.get('client_secret');

  // Fetch booking details
  const { data: booking } = useGetBooking(parseInt(bookingId || '0'));

  const handlePaymentSuccess = (paymentIntentId: string) => {
    navigate(`/booking/success?booking_id=${bookingId}&payment_intent=${paymentIntentId}`);
  };

  const handlePaymentError = (error: Error) => {
    console.error('Payment failed:', error);
    // Stay on page to allow retry
  };

  if (!clientSecret || !booking) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <div className="grid md:grid-cols-2 gap-8">
        {/* Left: Payment Summary */}
        <PaymentSummary
          services={booking.services}
          stylistName={booking.stylist_name}
          appointmentDate={booking.appointment_date}
          appointmentTime={booking.appointment_time}
          discountAmount={booking.discount_amount}
          promoCode={booking.promo_code}
        />

        {/* Right: Payment Form */}
        <div>
          <Elements
            stripe={stripePromise}
            options={{
              clientSecret,
              appearance: stripeConfig.appearance,
            }}
          >
            <CheckoutForm
              clientSecret={clientSecret}
              amount={booking.total_amount}
              onSuccess={handlePaymentSuccess}
              onError={handlePaymentError}
              returnUrl={`${window.location.origin}/booking/success?booking_id=${bookingId}`}
            />
          </Elements>
        </div>
      </div>
    </div>
  );
};
```

### Step 5: Update Booking Modal/Wizard

**File:** `src/components/booking/BookingModal.tsx` (or your booking component)

Add payment step to your wizard:

```tsx
const [step, setStep] = useState(1);
const [bookingData, setBookingData] = useState(null);
const [clientSecret, setClientSecret] = useState(null);

const createBookingMutation = useCreateBookingWithPayment();

const handleBookingSubmit = async (data) => {
  try {
    const result = await createBookingMutation.mutateAsync(data);
    
    setBookingData(result.booking);
    setClientSecret(result.clientSecret);
    setStep(3); // Move to payment step
  } catch (error) {
    toast({
      variant: 'destructive',
      title: 'Error',
      description: 'Failed to create booking',
    });
  }
};

return (
  <Dialog>
    <DialogContent>
      {step === 1 && <ServiceSelection onNext={...} />}
      {step === 2 && <DateTimeSelection onNext={handleBookingSubmit} />}
      {step === 3 && clientSecret && (
        <Elements stripe={stripePromise} options={{ clientSecret }}>
          <CheckoutForm
            clientSecret={clientSecret}
            amount={bookingData.total_amount}
            onSuccess={(paymentIntentId) => {
              navigate(`/booking/success?booking_id=${bookingData.id}&payment_intent=${paymentIntentId}`);
            }}
          />
        </Elements>
      )}
    </DialogContent>
  </Dialog>
);
```

---

## 🔄 Payment Flow Sequence

```typescript
// 1. User completes booking form
const bookingData = {
  stylist_id: 1,
  appointment_date: '2024-12-01',
  appointment_time: '14:00',
  services: [{ id: 1, price: 50, duration: 60 }],
  totalAmount: 50,
};

// 2. Create booking with "pending_payment" status
const booking = await createBooking({
  ...bookingData,
  status: 'pending_payment',
});

// 3. Create payment intent
const paymentIntent = await createPaymentIntent({
  bookingId: booking.id,
  amount: 50,
  customerEmail: user.email,
});

// 4. Show Stripe checkout form with clientSecret
<CheckoutForm clientSecret={paymentIntent.clientSecret} />

// 5. User completes payment
// Stripe processes payment

// 6. Webhook receives payment_intent.succeeded
// Backend updates booking:
//   - status: "confirmed"
//   - payment_status: "paid"

// 7. User sees success page
navigate('/booking/success?booking_id=123');
```

---

## 🎨 UI Flow Example

### Option A: In-Modal Payment (Wizard Style)

```tsx
<Dialog open={isOpen}>
  <DialogContent>
    {step === 1 && <ServicesStep />}
    {step === 2 && <DateTimeStep />}
    {step === 3 && <PaymentStep />}  {/* ← Add this */}
    {step === 4 && <ConfirmationStep />}
  </DialogContent>
</Dialog>
```

### Option B: Dedicated Checkout Page

```tsx
// After date/time selection
<Button onClick={() => {
  createBooking().then(result => {
    navigate(`/checkout?booking_id=${result.booking.id}&client_secret=${result.clientSecret}`);
  });
}}>
  Proceed to Payment
</Button>
```

---

## ⚙️ Backend Integration

### Express Server Setup

**File:** `server/express-webhook-server.ts`

```typescript
import express from 'express';
import paymentRoutes from './api/routes/payment-routes.js';

const app = express();

// IMPORTANT: Webhook route BEFORE body parser
app.use(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' })
);

// Then add body parser
app.use(express.json());

// Add payment routes
app.use('/api/payments', paymentRoutes);

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

---

## 🧪 Testing the Integration

### Test Flow

1. **Start servers:**
```bash
# Terminal 1: Backend
cd server && npm run dev

# Terminal 2: Frontend
npm run dev

# Terminal 3: Stripe webhooks
stripe listen --forward-to localhost:3000/api/payments/webhook
```

2. **Test booking flow:**
```
1. Navigate to booking page
2. Select services
3. Choose date/time
4. Fill payment form with test card: 4242 4242 4242 4242
5. Submit payment
6. Verify success page displays
7. Check Directus: booking status should be "confirmed"
8. Check Directus: transaction should be logged
```

3. **Test error scenarios:**
```
- Use declined card: 4000 0000 0000 0002
- Use 3D Secure card: 4000 0027 6000 3184
- Close browser during payment
- Test network interruption
```

---

## 🐛 Common Issues & Solutions

### Issue 1: "Stripe is not loaded"

**Solution:** Wrap component with `StripeProvider` or use conditional rendering:

```tsx
{stripe && elements ? (
  <CheckoutForm clientSecret={clientSecret} />
) : (
  <div>Loading payment system...</div>
)}
```

### Issue 2: Webhook not updating booking

**Solution:** Check:
1. Webhook secret is correct
2. Webhook endpoint is accessible
3. Directus connection is working
4. Check server logs for errors

### Issue 3: Payment succeeds but user sees error

**Solution:** This is expected for async webhooks. Implement:
```tsx
// Poll for booking status
const { data: booking } = useQuery({
  queryKey: ['booking', bookingId],
  queryFn: () => getBooking(bookingId),
  refetchInterval: 2000, // Poll every 2 seconds
  enabled: !!bookingId,
});

// Show success when status changes
useEffect(() => {
  if (booking?.status === 'confirmed') {
    navigate('/booking/success');
  }
}, [booking]);
```

---

## ✅ Integration Checklist

### Backend
- [ ] Payment routes added to Express server
- [ ] Webhook endpoint configured before body parser
- [ ] Environment variables set
- [ ] Directus connection tested
- [ ] Stripe webhooks configured in dashboard

### Frontend
- [ ] StripeProvider wraps app
- [ ] Payment routes added to router
- [ ] CheckoutForm integrated in booking flow
- [ ] Success/cancel pages accessible
- [ ] Error handling implemented

### Testing
- [ ] Test successful payment
- [ ] Test declined payment
- [ ] Test 3D Secure
- [ ] Verify booking updates
- [ ] Check transaction logging
- [ ] Test refund flow

### Production
- [ ] Switch to live Stripe keys
- [ ] Configure production webhook URL
- [ ] Set up error monitoring
- [ ] Enable email notifications
- [ ] Load test payment system

---

## 📞 Need Help?

**Quick References:**
- `STRIPE_QUICK_START.md` - Setup guide
- `STRIPE_INTEGRATION_COMPLETE.md` - Full overview
- `useBookings.ts` - Existing booking logic
- Stripe Docs: https://stripe.com/docs

**Testing Resources:**
- Test cards: https://stripe.com/docs/testing
- Webhook testing: `stripe trigger payment_intent.succeeded`
- Stripe Dashboard: https://dashboard.stripe.com/test

---

## 🚀 You're Almost There!

The payment system is **100% ready**. Just connect it to your booking flow following this guide, test thoroughly, and you're ready to accept payments!

**Estimated Time:** 2-3 hours for integration + 1-2 hours for testing = **Half a day to go live!**

Good luck! 🎉
