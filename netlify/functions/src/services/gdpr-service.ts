/**
 * GDPR Service
 * Handles GDPR compliance operations: data deletion, export, and anonymization
 * 
 * GDPR Compliance:
 * - Article 17: Right to erasure ("right to be forgotten")
 * - Article 20: Right to data portability
 * - Article 5(1)(e): Storage limitation (data retention)
 */

import { createDirectus, rest, readItems, deleteItem, updateItem } from '@directus/sdk';
import * as dotenv from 'dotenv';
import { logger, logError } from '../utils/logger.js';
import { stripe } from './stripe-service.js';
import crypto from 'crypto';

dotenv.config();

// Hash function for anonymizing IDs in logs
function hashId(id: string | number): string {
  return crypto.createHash('sha256').update(String(id)).digest('hex').substring(0, 16);
}

// Initialize Directus client
const directusUrl = process.env.DIRECTUS_URL || 'https://strandly.onrender.com';
const directusToken = process.env.DIRECTUS_ADMIN_TOKEN || '';

const directus = createDirectus(directusUrl).with(rest());

/**
 * Delete user data (GDPR Article 17)
 * Deletes all personal data associated with a user
 */
export async function deleteUserData(userId: string): Promise<{
  deletedRecords: {
    bookings: number;
    customers: number;
    transactions: number;
    stripeCustomers: number;
  };
}> {
  try {
    const deletedRecords = {
      bookings: 0,
      customers: 0,
      transactions: 0,
      stripeCustomers: 0,
    };

    // 1. Get all bookings for user
    const bookings = await directus.request(
      readItems('bookings', {
        filter: {
          user_id: { _eq: userId },
        },
        limit: -1,
      })
    );

    // Delete bookings (cascade should handle related records)
    for (const booking of bookings) {
      try {
        await directus.request(deleteItem('bookings', booking.id));
        deletedRecords.bookings++;
      } catch (error: any) {
        logger.warn('Failed to delete booking', {
          bookingId: hashId(booking.id),
          userId: hashId(userId),
          error: error.message,
        });
      }
    }

    // 2. Get and delete Stripe customer records
    const stripeCustomers = await directus.request(
      readItems('stripe_customers', {
        filter: {
          user_id: { _eq: userId },
        },
        limit: -1,
      })
    );

    for (const customer of stripeCustomers) {
      try {
        // Delete from Stripe (if customer ID exists)
        if (customer.stripe_customer_id) {
          try {
            await stripe.customers.del(customer.stripe_customer_id);
          } catch (stripeError: any) {
            // Customer may already be deleted in Stripe
            logger.warn('Stripe customer deletion failed', {
              customerId: hashId(customer.stripe_customer_id),
              error: stripeError.message,
            });
          }
        }

        // Delete from Directus
        await directus.request(deleteItem('stripe_customers', customer.id));
        deletedRecords.stripeCustomers++;
      } catch (error: any) {
        logger.warn('Failed to delete Stripe customer', {
          customerId: hashId(customer.id),
          userId: hashId(userId),
          error: error.message,
        });
      }
    }

    // 3. Get and delete transactions
    const transactions = await directus.request(
      readItems('transactions', {
        filter: {
          user_id: { _eq: userId },
        },
        limit: -1,
      })
    );

    for (const transaction of transactions) {
      try {
        await directus.request(deleteItem('transactions', transaction.id));
        deletedRecords.transactions++;
      } catch (error: any) {
        logger.warn('Failed to delete transaction', {
          transactionId: hashId(transaction.id),
          userId: hashId(userId),
          error: error.message,
        });
      }
    }

    // 4. Delete customer records (if separate collection exists)
    try {
      const customers = await directus.request(
        readItems('customers', {
          filter: {
            user_id: { _eq: userId },
          },
          limit: -1,
        })
      );

      for (const customer of customers) {
        try {
          await directus.request(deleteItem('customers', customer.id));
          deletedRecords.customers++;
        } catch (error: any) {
          logger.warn('Failed to delete customer', {
            customerId: hashId(customer.id),
            userId: hashId(userId),
            error: error.message,
          });
        }
      }
    } catch (error: any) {
      // Customers collection may not exist
      logger.debug('Customers collection not found or empty', {
        userId: hashId(userId),
      });
    }

    logger.info('User data deletion completed', {
      userId: hashId(userId),
      deletedRecords,
    });

    return { deletedRecords };
  } catch (error: any) {
    logError(error as Error, {
      action: 'deleteUserData',
      userId: hashId(userId),
    });
    throw error;
  }
}

/**
 * Export user data (GDPR Article 20)
 * Exports all personal data associated with a user in machine-readable format
 */
export async function exportUserData(userId: string): Promise<{
  user: {
    id: string;
    exportedAt: string;
  };
  bookings: any[];
  transactions: any[];
  stripeCustomers: any[];
  recordCount: number;
}> {
  try {
    // 1. Get all bookings
    const bookings = await directus.request(
      readItems('bookings', {
        filter: {
          user_id: { _eq: userId },
        },
        limit: -1,
        fields: ['*'],
      })
    );

    // 2. Get all transactions
    const transactions = await directus.request(
      readItems('transactions', {
        filter: {
          user_id: { _eq: userId },
        },
        limit: -1,
        fields: ['*'],
      })
    );

    // 3. Get Stripe customer records
    const stripeCustomers = await directus.request(
      readItems('stripe_customers', {
        filter: {
          user_id: { _eq: userId },
        },
        limit: -1,
        fields: ['*'],
      })
    );

    // 4. Get Stripe customer data (if customer ID exists)
    const stripeCustomerData = [];
    for (const customer of stripeCustomers) {
      if (customer.stripe_customer_id) {
        try {
          const stripeCustomer = await stripe.customers.retrieve(customer.stripe_customer_id);
          
          // Check if customer was deleted
          if (stripeCustomer.deleted) {
            stripeCustomerData.push({
              id: stripeCustomer.id,
              deleted: true,
            });
            continue;
          }
          
          // Type guard to ensure it's a Customer object, not DeletedCustomer
          if ('email' in stripeCustomer && 'created' in stripeCustomer) {
            stripeCustomerData.push({
              id: stripeCustomer.id,
              email: stripeCustomer.email || null,
              created: new Date(stripeCustomer.created * 1000).toISOString(),
              // Don't include full payment methods for security
              hasPaymentMethods: stripeCustomer.invoice_settings?.default_payment_method ? true : false,
            });
          }
        } catch (error: any) {
          logger.warn('Failed to retrieve Stripe customer', {
            customerId: hashId(customer.stripe_customer_id),
            error: error.message,
          });
        }
      }
    }

    const recordCount = bookings.length + transactions.length + stripeCustomers.length;

    logger.info('User data export completed', {
      userId: hashId(userId),
      recordCount,
    });

    return {
      user: {
        id: userId,
        exportedAt: new Date().toISOString(),
      },
      bookings: bookings.map(b => ({
        id: b.id,
        appointmentDate: b.appointment_date,
        appointmentTime: b.appointment_time,
        services: b.services,
        totalAmount: b.total_amount,
        status: b.status,
        paymentStatus: b.payment_status,
        createdAt: b.created_at,
        updatedAt: b.updated_at,
      })),
      transactions: transactions.map(t => ({
        id: t.id,
        type: t.type,
        status: t.status,
        amount: t.amount,
        currency: t.currency,
        createdAt: t.created_at,
      })),
      stripeCustomers: stripeCustomerData,
      recordCount,
    };
  } catch (error: any) {
    logError(error as Error, {
      action: 'exportUserData',
      userId: hashId(userId),
    });
    throw error;
  }
}

/**
 * Anonymize user data (for data retention compliance)
 * Replaces PII with anonymized values instead of deleting
 */
export async function anonymizeUserData(userId: string): Promise<{
  anonymizedRecords: {
    bookings: number;
    customers: number;
    transactions: number;
  };
}> {
  try {
    const anonymizedRecords = {
      bookings: 0,
      customers: 0,
      transactions: 0,
    };

    // Generate anonymized identifier
    const anonymizedId = `anon_${crypto.randomBytes(8).toString('hex')}`;
    const anonymizedEmail = `anon_${crypto.randomBytes(8).toString('hex')}@deleted.local`;

    // 1. Anonymize bookings
    const bookings = await directus.request(
      readItems('bookings', {
        filter: {
          user_id: { _eq: userId },
        },
        limit: -1,
      })
    );

    for (const booking of bookings) {
      try {
        await directus.request(
          updateItem('bookings', booking.id, {
            user_id: anonymizedId,
            client_name: '[Anonymized]',
            client_email: anonymizedEmail,
            client_phone: null,
            notes: '[Anonymized]',
          })
        );
        anonymizedRecords.bookings++;
      } catch (error: any) {
        logger.warn('Failed to anonymize booking', {
          bookingId: hashId(booking.id),
          error: error.message,
        });
      }
    }

    // 2. Anonymize customer records
    try {
      const customers = await directus.request(
        readItems('customers', {
          filter: {
            user_id: { _eq: userId },
          },
          limit: -1,
        })
      );

      for (const customer of customers) {
        try {
          await directus.request(
            updateItem('customers', customer.id, {
              user_id: anonymizedId,
              email: anonymizedEmail,
              name: '[Anonymized]',
              phone: null,
            })
          );
          anonymizedRecords.customers++;
        } catch (error: any) {
          logger.warn('Failed to anonymize customer', {
            customerId: hashId(customer.id),
            error: error.message,
          });
        }
      }
    } catch (error: any) {
      // Customers collection may not exist
      logger.debug('Customers collection not found', {
        userId: hashId(userId),
      });
    }

    // 3. Anonymize transactions
    const transactions = await directus.request(
      readItems('transactions', {
        filter: {
          user_id: { _eq: userId },
        },
        limit: -1,
      })
    );

    for (const transaction of transactions) {
      try {
        await directus.request(
          updateItem('transactions', transaction.id, {
            user_id: anonymizedId,
          })
        );
        anonymizedRecords.transactions++;
      } catch (error: any) {
        logger.warn('Failed to anonymize transaction', {
          transactionId: hashId(transaction.id),
          error: error.message,
        });
      }
    }

    logger.info('User data anonymization completed', {
      userId: hashId(userId),
      anonymizedRecords,
    });

    return { anonymizedRecords };
  } catch (error: any) {
    logError(error as Error, {
      action: 'anonymizeUserData',
      userId: hashId(userId),
    });
    throw error;
  }
}

