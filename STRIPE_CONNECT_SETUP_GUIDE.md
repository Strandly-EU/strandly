# Stripe Connect Setup Guide - Stylists & Clients

## 🚀 Overview

This guide shows you how to connect Stripe Connect for stylists to receive payouts and for clients to pay for bookings.

---

## 📋 Features

### For Stylists
- ✅ Create Stripe Connect account
- ✅ Complete onboarding process
- ✅ Receive payouts (90% of booking payments)
- ✅ View account status
- ✅ Update account information

### For Clients
- ✅ Pay for bookings securely
- ✅ Use saved payment methods
- ✅ Receive payment confirmations
- ✅ View booking history

---

## 🎯 Stylist Billing Setup

### Step 1: Access Billing Settings

Stylists can access billing settings from:
- **Stylist Dashboard** → **Account** tab → **Billing & Payouts** section
- **Account Settings** → **Payment** tab → **Billing Setup** component

### Step 2: Create Connect Account

1. Click **"Create Billing Account"** button
2. System creates a Stripe Connect Express account
3. Account is saved to Directus
4. Status: **Pending** (onboarding required)

### Step 3: Complete Onboarding

1. Click **"Complete Onboarding"** button
2. Redirected to Stripe onboarding page
3. Complete required information:
   - Business information
   - Bank account details
   - Tax information
   - Identity verification
4. Return to dashboard after completion
5. Status: **Completed** (ready to receive payouts)

### Step 4: Verify Account Status

- **Charges Enabled**: Yes (can receive payments)
- **Payouts Enabled**: Yes (can receive payouts)
- **Details Submitted**: Yes (onboarding complete)
- **Account Status**: Active

---

## 💳 Client Payment Flow

### Step 1: Create Booking

1. Client selects stylist
2. Client selects services
3. Client selects date and time
4. Client proceeds to checkout

### Step 2: Payment Checkout

1. Frontend creates booking in Directus (status: `pending_payment`)
2. Frontend calls Stripe Server to create payment intent
3. Stripe Server creates payment intent
4. Frontend displays Stripe Elements checkout form
5. Client enters payment details
6. Client completes payment

### Step 3: Payment Processing

1. Stripe processes payment
2. Stripe sends webhook: `payment_intent.succeeded`
3. Stripe Server handles webhook:
   - Updates booking status: `paid`
   - Creates transfer to stylist (90%)
   - Calculates commission (10%)
   - Creates payout record
4. Client redirected to success page

### Step 4: Payout Processing

1. Transfer created to stylist's Connect account (90%)
2. Commission retained by platform (10%)
3. Stylist receives payout to bank account
4. Payout status tracked in Directus

---

## 🔧 Integration Points

### Frontend Components

#### BillingSetup Component
- Location: `src/components/billing/BillingSetup.tsx`
- Purpose: Allows stylists to set up their Stripe Connect account
- Features:
  - Create Connect account
  - Generate onboarding link
  - Display account status
  - Handle onboarding callback

#### Stripe Connect Client
- Location: `src/lib/stripe-connect-client.ts`
- Purpose: API client for Stripe Connect endpoints
- Methods:
  - `createConnectAccount()` - Create Connect account
  - `createOnboardingLink()` - Generate onboarding link
  - `getAccountStatus()` - Get account status
  - `getAccountDetails()` - Get account details

#### Stripe Server Client
- Location: `src/lib/stripe-server-client.ts`
- Purpose: API client for payment processing
- Methods:
  - `createPaymentIntent()` - Create payment intent
  - `getPaymentStatus()` - Get payment status
  - `createRefund()` - Create refund

### Backend Endpoints

#### Connect Endpoints
- `POST /api/connect/create-account` - Create Connect account
- `POST /api/connect/create-onboarding-link` - Generate onboarding link
- `GET /api/connect/account-status/:stylistId` - Get account status
- `GET /api/connect/account-details/:stylistId` - Get account details

#### Payment Endpoints
- `POST /api/payments/create-intent` - Create payment intent
- `GET /api/payments/:paymentIntentId` - Get payment status
- `POST /api/payments/refund` - Create refund

---

## 🧪 Testing

### Test Stylist Onboarding

1. **Create Connect Account**
   ```bash
   # Frontend: Click "Create Billing Account"
   # Backend: POST /api/connect/create-account
   ```

2. **Generate Onboarding Link**
   ```bash
   # Frontend: Click "Complete Onboarding"
   # Backend: POST /api/connect/create-onboarding-link
   ```

3. **Complete Onboarding**
   - Use Stripe test mode
   - Fill in test information
   - Complete verification
   - Return to dashboard

4. **Verify Account Status**
   ```bash
   # Frontend: Check account status
   # Backend: GET /api/connect/account-status/:stylistId
   ```

### Test Client Payment

1. **Create Booking**
   - Select stylist
   - Select services
   - Proceed to checkout

2. **Complete Payment**
   - Use test card: `4242 4242 4242 4242`
   - Complete payment
   - Verify success page

3. **Verify Payment Processing**
   - Check booking status: `paid`
   - Verify transfer created (90% to stylist)
   - Check commission calculated (10%)
   - Verify payout record created

---

## 🔍 Troubleshooting

### Stylist Onboarding Issues

**Issue**: Onboarding link not working
**Solutions**:
1. Check Stripe Server is running
2. Verify environment variables are set
3. Check webhook endpoint is configured
4. Review server logs

**Issue**: Account status not updating
**Solutions**:
1. Check webhook processing
2. Verify account ID in Directus
3. Check Stripe Dashboard for account status
4. Review server logs

### Client Payment Issues

**Issue**: Payment intent creation fails
**Solutions**:
1. Check Clerk authentication
2. Verify Stripe server URL
3. Check network connectivity
4. Review server logs

**Issue**: Payment processing fails
**Solutions**:
1. Check Stripe test mode
2. Verify test card number
3. Check card expiry date
4. Review Stripe Dashboard

**Issue**: Transfer not created
**Solutions**:
1. Check Connect account status
2. Verify stylist has Connect account
3. Check account payout status
4. Review transfer creation logs

---

## 📊 Commission Structure

### Platform Commission: 10%
- Configurable via `STRIPE_COMMISSION_PERCENTAGE`
- Calculated automatically on each payment
- Retained by platform

### Stylist Payout: 90%
- Transferred immediately after payment
- Via Stripe Connect transfer
- Stylist receives funds in their Connect account

### Example
```
Booking Total: €100.00
  ├─ Platform Commission (10%): €10.00
  └─ Stylist Payout (90%): €90.00
```

---

## ✅ Verification Checklist

### Stylist Setup
- [ ] Connect account created
- [ ] Onboarding completed
- [ ] Account status: Active
- [ ] Charges enabled: Yes
- [ ] Payouts enabled: Yes
- [ ] Details submitted: Yes

### Client Payment
- [ ] Payment intent created
- [ ] Payment processed
- [ ] Booking status: Paid
- [ ] Transfer created (90% to stylist)
- [ ] Commission calculated (10%)
- [ ] Payout record created

### Integration
- [ ] Frontend connects to backend
- [ ] Authentication works
- [ ] Payment flow works
- [ ] Webhook processing works
- [ ] Commission calculation works
- [ ] Stylist payout works

---

## 📚 Additional Resources

- [Frontend Integration Guide](./FRONTEND_INTEGRATION_GUIDE.md)
- [Stripe Server Implementation](../stripe-server/STRIPE_MARKETPLACE_IMPLEMENTATION.md)
- [Stripe Connect Documentation](https://stripe.com/docs/connect)
- [Stripe Connect Express Accounts](https://stripe.com/docs/connect/express-accounts)

---

## 🎉 Ready to Go!

The Stripe Connect integration is complete and ready for use. Stylists can set up their billing accounts and clients can pay for bookings securely.

**Next Steps**:
1. Test stylist onboarding flow
2. Test client payment flow
3. Deploy to production
4. Monitor payment processing
5. Gather user feedback

---

**Last Updated**: 2025-11-12
**Version**: 1.0.0

