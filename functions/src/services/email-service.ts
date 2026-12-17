/**
 * Email Notification Service
 * Sends transactional emails for payment events using Directus
 */

import { logger, logError } from '../utils/logger.js';

const DIRECTUS_URL = process.env.DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = process.env.DIRECTUS_ADMIN_TOKEN || '';

/**
 * Send email via Directus mail utility
 */
async function sendEmailViaDirectus(params: {
  to: string;
  subject: string;
  html: string;
  from?: string;
}): Promise<{ success: boolean; error?: string }> {
  const { to, subject, html, from = 'hello@strandlyeu.com' } = params;

  try {
    if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
      logger.warn('Directus URL or token not configured, skipping email send');
      return { success: false, error: 'Email service not configured' };
    }

    // Try Directus utilities endpoint for mail sending
    const mailResponse = await fetch(`${DIRECTUS_URL}/utils/send-mail`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to,
        from,
        subject,
        body: html,
        type: 'html',
      }),
    });

    if (!mailResponse.ok) {
      // Fallback: Try alternative mail endpoint
      const errorText = await mailResponse.text();
      logger.warn('Utilities mail endpoint not available, trying alternative:', errorText);

      const altResponse = await fetch(`${DIRECTUS_URL}/mail`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to,
          from,
          subject,
          body: html,
          type: 'html',
        }),
      });

      if (!altResponse.ok) {
        const altErrorText = await altResponse.text();
        logger.warn('Standard mail endpoint also not available:', altErrorText);
        return { success: false, error: 'Email service unavailable' };
      }
    }

    logger.info('Email sent successfully', { to: to.replace(/(.{2})(.*)(@.*)/, '$1***$3'), subject });
    return { success: true };
  } catch (error: any) {
    logError(error as Error, { action: 'sendEmail', to: to.replace(/(.{2})(.*)(@.*)/, '$1***$3') });
    return { success: false, error: error.message };
  }
}

/**
 * Generate payment confirmation email HTML
 */
function generatePaymentConfirmationEmail(params: {
  customerName: string;
  bookingId: number;
  amount: number;
  currency: string;
  services: string[];
  bookingDate: string;
  stylistName?: string;
}): string {
  const { customerName, bookingId, amount, currency, services, bookingDate, stylistName } = params;
  const formattedAmount = (amount / 100).toFixed(2);
  const currencySymbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .container {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #6B3F1D 0%, #8B4513 100%);
      color: white;
      padding: 20px;
      border-radius: 8px 8px 0 0;
      margin: -30px -30px 30px -30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      background-color: #fafafa;
      padding: 20px;
      border-radius: 6px;
      border-left: 4px solid #6B3F1D;
    }
    .info-row {
      margin-bottom: 15px;
      padding-bottom: 15px;
      border-bottom: 1px solid #e0e0e0;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .label {
      font-weight: 600;
      color: #6B3F1D;
      display: block;
      margin-bottom: 5px;
      font-size: 14px;
    }
    .value {
      color: #333;
      font-size: 15px;
    }
    .amount {
      font-size: 24px;
      font-weight: 700;
      color: #6B3F1D;
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #6B3F1D;
      color: white;
      text-decoration: none;
      border-radius: 6px;
      margin-top: 20px;
      font-weight: 600;
    }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      text-align: center;
      color: #666;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Payment Confirmed ✅</h1>
    </div>
    
    <div class="content">
      <p>Dear ${customerName},</p>
      
      <p>Your payment has been successfully processed. Thank you for your booking!</p>
      
      <div class="info-row">
        <span class="label">Booking ID</span>
        <span class="value">#${bookingId}</span>
      </div>
      
      <div class="info-row">
        <span class="label">Amount Paid</span>
        <span class="value amount">${currencySymbol}${formattedAmount}</span>
      </div>
      
      <div class="info-row">
        <span class="label">Services</span>
        <span class="value">${services.join(', ')}</span>
      </div>
      
      ${stylistName ? `
      <div class="info-row">
        <span class="label">Stylist</span>
        <span class="value">${stylistName}</span>
      </div>
      ` : ''}
      
      <div class="info-row">
        <span class="label">Booking Date</span>
        <span class="value">${bookingDate}</span>
      </div>
      
      <p style="margin-top: 20px;">Your booking is confirmed and we're looking forward to seeing you!</p>
      
      <a href="${process.env.FRONTEND_URL || 'https://strandlyeu.com'}/bookings" class="button">View My Bookings</a>
    </div>
    
    <div class="footer">
      <p>© ${new Date().getFullYear()} Strandly - Celebrating Afro hair beauty across Europe</p>
      <p>If you have any questions, please contact us at hello@strandlyeu.com</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generate payment failure email HTML
 */
function generatePaymentFailureEmail(params: {
  customerName: string;
  bookingId: number;
  amount: number;
  currency: string;
  errorMessage?: string;
}): string {
  const { customerName, bookingId, amount, currency, errorMessage } = params;
  const formattedAmount = (amount / 100).toFixed(2);
  const currencySymbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .container {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #d32f2f 0%, #c62828 100%);
      color: white;
      padding: 20px;
      border-radius: 8px 8px 0 0;
      margin: -30px -30px 30px -30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      background-color: #fafafa;
      padding: 20px;
      border-radius: 6px;
      border-left: 4px solid #d32f2f;
    }
    .info-row {
      margin-bottom: 15px;
      padding-bottom: 15px;
      border-bottom: 1px solid #e0e0e0;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .label {
      font-weight: 600;
      color: #6B3F1D;
      display: block;
      margin-bottom: 5px;
      font-size: 14px;
    }
    .value {
      color: #333;
      font-size: 15px;
    }
    .error-message {
      background-color: #ffebee;
      padding: 15px;
      border-radius: 6px;
      border-left: 4px solid #d32f2f;
      margin: 20px 0;
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #6B3F1D;
      color: white;
      text-decoration: none;
      border-radius: 6px;
      margin-top: 20px;
      font-weight: 600;
    }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      text-align: center;
      color: #666;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Payment Failed ❌</h1>
    </div>
    
    <div class="content">
      <p>Dear ${customerName},</p>
      
      <p>We were unable to process your payment for booking #${bookingId}.</p>
      
      ${errorMessage ? `
      <div class="error-message">
        <strong>Error:</strong> ${errorMessage}
      </div>
      ` : ''}
      
      <div class="info-row">
        <span class="label">Booking ID</span>
        <span class="value">#${bookingId}</span>
      </div>
      
      <div class="info-row">
        <span class="label">Amount</span>
        <span class="value">${currencySymbol}${formattedAmount}</span>
      </div>
      
      <p style="margin-top: 20px;">Please check your payment method and try again. If you continue to experience issues, please contact us.</p>
      
      <a href="${process.env.FRONTEND_URL || 'https://strandlyeu.com'}/bookings/${bookingId}" class="button">Retry Payment</a>
    </div>
    
    <div class="footer">
      <p>© ${new Date().getFullYear()} Strandly - Celebrating Afro hair beauty across Europe</p>
      <p>If you need assistance, please contact us at hello@strandlyeu.com</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generate refund confirmation email HTML
 */
function generateRefundConfirmationEmail(params: {
  customerName: string;
  bookingId: number;
  refundAmount: number;
  currency: string;
  originalAmount: number;
}): string {
  const { customerName, bookingId, refundAmount, currency, originalAmount } = params;
  const formattedRefundAmount = (refundAmount / 100).toFixed(2);
  const formattedOriginalAmount = (originalAmount / 100).toFixed(2);
  const currencySymbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .container {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #6B3F1D 0%, #8B4513 100%);
      color: white;
      padding: 20px;
      border-radius: 8px 8px 0 0;
      margin: -30px -30px 30px -30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      background-color: #fafafa;
      padding: 20px;
      border-radius: 6px;
      border-left: 4px solid #6B3F1D;
    }
    .info-row {
      margin-bottom: 15px;
      padding-bottom: 15px;
      border-bottom: 1px solid #e0e0e0;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .label {
      font-weight: 600;
      color: #6B3F1D;
      display: block;
      margin-bottom: 5px;
      font-size: 14px;
    }
    .value {
      color: #333;
      font-size: 15px;
    }
    .amount {
      font-size: 24px;
      font-weight: 700;
      color: #6B3F1D;
    }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      text-align: center;
      color: #666;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Refund Processed 💰</h1>
    </div>
    
    <div class="content">
      <p>Dear ${customerName},</p>
      
      <p>Your refund for booking #${bookingId} has been processed successfully.</p>
      
      <div class="info-row">
        <span class="label">Booking ID</span>
        <span class="value">#${bookingId}</span>
      </div>
      
      <div class="info-row">
        <span class="label">Original Amount</span>
        <span class="value">${currencySymbol}${formattedOriginalAmount}</span>
      </div>
      
      <div class="info-row">
        <span class="label">Refund Amount</span>
        <span class="value amount">${currencySymbol}${formattedRefundAmount}</span>
      </div>
      
      <p style="margin-top: 20px;">The refund will be credited back to your original payment method within 5-10 business days.</p>
      
      <a href="${process.env.FRONTEND_URL || 'https://strandlyeu.com'}/bookings" class="button">View My Bookings</a>
    </div>
    
    <div class="footer">
      <p>© ${new Date().getFullYear()} Strandly - Celebrating Afro hair beauty across Europe</p>
      <p>If you have any questions, please contact us at hello@strandlyeu.com</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generate stylist notification email HTML
 */
function generateStylistNotificationEmail(params: {
  stylistName: string;
  bookingId: number;
  customerName: string;
  services: string[];
  amount: number;
  currency: string;
  bookingDate: string;
}): string {
  const { stylistName, bookingId, customerName, services, amount, currency, bookingDate } = params;
  const formattedAmount = (amount / 100).toFixed(2);
  const currencySymbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .container {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #6B3F1D 0%, #8B4513 100%);
      color: white;
      padding: 20px;
      border-radius: 8px 8px 0 0;
      margin: -30px -30px 30px -30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      background-color: #fafafa;
      padding: 20px;
      border-radius: 6px;
      border-left: 4px solid #6B3F1D;
    }
    .info-row {
      margin-bottom: 15px;
      padding-bottom: 15px;
      border-bottom: 1px solid #e0e0e0;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .label {
      font-weight: 600;
      color: #6B3F1D;
      display: block;
      margin-bottom: 5px;
      font-size: 14px;
    }
    .value {
      color: #333;
      font-size: 15px;
    }
    .amount {
      font-size: 24px;
      font-weight: 700;
      color: #6B3F1D;
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #6B3F1D;
      color: white;
      text-decoration: none;
      border-radius: 6px;
      margin-top: 20px;
      font-weight: 600;
    }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      text-align: center;
      color: #666;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>New Booking Received 🎉</h1>
    </div>
    
    <div class="content">
      <p>Dear ${stylistName},</p>
      
      <p>You have received a new booking! Payment has been confirmed.</p>
      
      <div class="info-row">
        <span class="label">Booking ID</span>
        <span class="value">#${bookingId}</span>
      </div>
      
      <div class="info-row">
        <span class="label">Customer</span>
        <span class="value">${customerName}</span>
      </div>
      
      <div class="info-row">
        <span class="label">Services</span>
        <span class="value">${services.join(', ')}</span>
      </div>
      
      <div class="info-row">
        <span class="label">Amount</span>
        <span class="value amount">${currencySymbol}${formattedAmount}</span>
      </div>
      
      <div class="info-row">
        <span class="label">Booking Date</span>
        <span class="value">${bookingDate}</span>
      </div>
      
      <p style="margin-top: 20px;">Your payout will be processed according to your payout schedule.</p>
      
      <a href="${process.env.FRONTEND_URL || 'https://strandlyeu.com'}/dashboard/bookings" class="button">View Booking</a>
    </div>
    
    <div class="footer">
      <p>© ${new Date().getFullYear()} Strandly - Celebrating Afro hair beauty across Europe</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Send payment confirmation email to customer
 */
export async function sendPaymentConfirmationEmail(params: {
  customerEmail: string;
  customerName: string;
  bookingId: number;
  amount: number;
  currency: string;
  services: string[];
  bookingDate: string;
  stylistName?: string;
}): Promise<void> {
  try {
    const html = generatePaymentConfirmationEmail(params);
    const result = await sendEmailViaDirectus({
      to: params.customerEmail,
      subject: `Payment Confirmed - Booking #${params.bookingId}`,
      html,
    });

    if (!result.success) {
      logger.warn('Failed to send payment confirmation email', {
        bookingId: params.bookingId,
        error: result.error,
      });
    }
  } catch (error: any) {
    logError(error as Error, {
      action: 'sendPaymentConfirmationEmail',
      bookingId: params.bookingId,
    });
  }
}

/**
 * Send payment failure notification to customer
 */
export async function sendPaymentFailureEmail(params: {
  customerEmail: string;
  customerName: string;
  bookingId: number;
  amount: number;
  currency: string;
  errorMessage?: string;
}): Promise<void> {
  try {
    const html = generatePaymentFailureEmail(params);
    const result = await sendEmailViaDirectus({
      to: params.customerEmail,
      subject: `Payment Failed - Booking #${params.bookingId}`,
      html,
    });

    if (!result.success) {
      logger.warn('Failed to send payment failure email', {
        bookingId: params.bookingId,
        error: result.error,
      });
    }
  } catch (error: any) {
    logError(error as Error, {
      action: 'sendPaymentFailureEmail',
      bookingId: params.bookingId,
    });
  }
}

/**
 * Send refund confirmation email to customer
 */
export async function sendRefundConfirmationEmail(params: {
  customerEmail: string;
  customerName: string;
  bookingId: number;
  refundAmount: number;
  currency: string;
  originalAmount: number;
}): Promise<void> {
  try {
    const html = generateRefundConfirmationEmail(params);
    const result = await sendEmailViaDirectus({
      to: params.customerEmail,
      subject: `Refund Processed - Booking #${params.bookingId}`,
      html,
    });

    if (!result.success) {
      logger.warn('Failed to send refund confirmation email', {
        bookingId: params.bookingId,
        error: result.error,
      });
    }
  } catch (error: any) {
    logError(error as Error, {
      action: 'sendRefundConfirmationEmail',
      bookingId: params.bookingId,
    });
  }
}

/**
 * Send new booking notification to stylist
 */
export async function sendStylistNotificationEmail(params: {
  stylistEmail: string;
  stylistName: string;
  bookingId: number;
  customerName: string;
  services: string[];
  amount: number;
  currency: string;
  bookingDate: string;
}): Promise<void> {
  try {
    const html = generateStylistNotificationEmail(params);
    const result = await sendEmailViaDirectus({
      to: params.stylistEmail,
      subject: `New Booking Received - Booking #${params.bookingId}`,
      html,
    });

    if (!result.success) {
      logger.warn('Failed to send stylist notification email', {
        bookingId: params.bookingId,
        error: result.error,
      });
    }
  } catch (error: any) {
    logError(error as Error, {
      action: 'sendStylistNotificationEmail',
      bookingId: params.bookingId,
    });
  }
}

