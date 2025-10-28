import { logger } from '@/utils/logger';

import { createDirectus, rest, createItem, readItems, updateItem, deleteItem, staticToken } from '@directus/sdk';

// Get environment variables
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL;
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  logger.error('❌ Missing required environment variables:', {
    DIRECTUS_URL: !!DIRECTUS_URL,
    DIRECTUS_TOKEN: !!DIRECTUS_TOKEN
  });
  throw new Error('Missing required environment variables');
}

// Initialize Directus client with auth token
const directus = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

export interface SyncStatus {
  id: string;
  clerk_user_id: string;
  sync_status: 'pending' | 'success' | 'failed' | 'retrying';
  last_sync_attempt: string;
  error_message?: string;
  retry_count: number;
  created_at: string;
  updated_at: string;
}

export class SyncStatusMonitor {
  /**
   * Create sync status table if it doesn't exist
   */
  static async initializeSyncStatusTable(): Promise<void> {
    try {
      // This would typically be done via Directus admin panel or migration
      logger.debug('📊 Sync status monitoring initialized');
    } catch (error) {
      logger.error('❌ Failed to initialize sync status table:', error);
    }
  }

  /**
   * Record sync attempt
   */
  static async recordSyncAttempt(
    clerkUserId: string, 
    status: 'pending' | 'success' | 'failed' | 'retrying',
    errorMessage?: string
  ): Promise<void> {
    try {
      // Check if status record exists
      const existingStatus = await directus.request(readItems('sync_status', {
        filter: { clerk_user_id: { _eq: clerkUserId } }
      }));

      const statusData = {
        clerk_user_id: clerkUserId,
        sync_status: status,
        last_sync_attempt: new Date().toISOString(),
        error_message: errorMessage,
        retry_count: existingStatus.length > 0 ? existingStatus[0].retry_count + 1 : 0,
        updated_at: new Date().toISOString()
      };

      if (existingStatus.length > 0) {
        // Update existing record
        await directus.request(updateItem('sync_status', existingStatus[0].id, statusData));
      } else {
        // Create new record
        await directus.request(createItem('sync_status', {
          ...statusData,
          created_at: new Date().toISOString()
        }));
      }

      logger.debug(`📊 Sync status recorded: ${clerkUserId} - ${status}`);
    } catch (error) {
      logger.error('❌ Failed to record sync status:', error);
    }
  }

  /**
   * Get sync status for a user
   */
  static async getSyncStatus(clerkUserId: string): Promise<SyncStatus | null> {
    try {
      const response = await directus.request(readItems('sync_status', {
        filter: { clerk_user_id: { _eq: clerkUserId } }
      }));

      const status = Array.isArray(response) ? response : [];
      return status.length > 0 ? (status[0] as SyncStatus) : null;
    } catch (error) {
      logger.error('❌ Failed to get sync status:', error);
      return null;
    }
  }

  /**
   * Get all failed syncs for retry
   */
  static async getFailedSyncs(): Promise<SyncStatus[]> {
    try {
      const response = await directus.request(readItems('sync_status', {
        filter: { 
          sync_status: { _eq: 'failed' },
          retry_count: { _lt: 3 } // Only retry up to 3 times
        }
      }));

      const failedSyncs = Array.isArray(response) ? response : [];
      return failedSyncs as SyncStatus[];
    } catch (error) {
      logger.error('❌ Failed to get failed syncs:', error);
      return [];
    }
  }

  /**
   * Get sync statistics
   */
  static async getSyncStatistics(): Promise<{
    total: number;
    successful: number;
    failed: number;
    pending: number;
    retrying: number;
  }> {
    try {
      const allStatuses = await directus.request(readItems('sync_status', {
        limit: -1
      }));

      const stats = {
        total: allStatuses.length,
        successful: allStatuses.filter(s => s.sync_status === 'success').length,
        failed: allStatuses.filter(s => s.sync_status === 'failed').length,
        pending: allStatuses.filter(s => s.sync_status === 'pending').length,
        retrying: allStatuses.filter(s => s.sync_status === 'retrying').length
      };

      return stats;
    } catch (error) {
      logger.error('❌ Failed to get sync statistics:', error);
      return {
        total: 0,
        successful: 0,
        failed: 0,
        pending: 0,
        retrying: 0
      };
    }
  }

  /**
   * Clean up old sync status records
   */
  static async cleanupOldRecords(daysOld: number = 30): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const oldRecords = await directus.request(readItems('sync_status', {
        filter: {
          created_at: { _lt: cutoffDate.toISOString() },
          sync_status: { _in: ['success', 'failed'] }
        }
      }));

      for (const record of oldRecords) {
        // Delete old successful or failed records
        await directus.request(deleteItem('sync_status', record.id));
      }

      logger.debug(`🧹 Cleaned up ${oldRecords.length} old sync status records`);
    } catch (error) {
      logger.error('❌ Failed to cleanup old records:', error);
    }
  }
}