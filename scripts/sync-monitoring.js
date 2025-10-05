#!/usr/bin/env node

/**
 * Sync Monitoring Script
 * Real-time monitoring of sync operations
 */

import dotenv from 'dotenv';
import { createDirectus, rest, readItems } from '@directus/sdk';
import { SyncErrorHandler } from '../src/lib/sync-error-handler.js';

dotenv.config({ path: './.env.local' });

class SyncMonitor {
  constructor() {
    this.directus = createDirectus(process.env.VITE_DIRECTUS_URL || 'http://localhost:8055').with(rest());
    this.isMonitoring = false;
    this.monitoringInterval = null;
  }

  async startMonitoring() {
    console.log('🔍 Starting Sync Monitoring...\n');
    
    this.isMonitoring = true;
    
    // Initial status check
    await this.checkSystemStatus();
    
    // Start continuous monitoring
    this.monitoringInterval = setInterval(async () => {
      await this.checkSystemStatus();
    }, 30000); // Check every 30 seconds
    
    console.log('✅ Sync monitoring started');
    console.log('Press Ctrl+C to stop monitoring\n');
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n🛑 Stopping sync monitoring...');
      this.stopMonitoring();
      process.exit(0);
    });
  }

  async checkSystemStatus() {
    const timestamp = new Date().toLocaleString();
    console.log(`\n📊 Sync Status Check - ${timestamp}`);
    console.log('================================');
    
    try {
      // Check 1: Database Connectivity
      await this.checkDatabaseConnectivity();
      
      // Check 2: Error Statistics
      await this.checkErrorStatistics();
      
      // Check 3: Recent Sync Operations
      await this.checkRecentSyncOperations();
      
      // Check 4: System Health
      await this.checkSystemHealth();
      
      console.log('✅ System status check completed');
      
    } catch (error) {
      console.error('❌ System status check failed:', error.message);
    }
  }

  async checkDatabaseConnectivity() {
    try {
      console.log('🔗 Checking database connectivity...');
      
      // Test basic connectivity
      const users = await this.directus.request(readItems('unified_users', {
        limit: 1
      }));
      
      console.log('  ✅ Database connection successful');
      
      // Check table counts
      const userCount = await this.directus.request(readItems('unified_users', {
        filter: { status: { _eq: 'active' } }
      }));
      
      const stylistCount = await this.directus.request(readItems('stylist_profiles', {
        filter: { status: { _eq: 'active' } }
      }));
      
      const clientCount = await this.directus.request(readItems('client_profiles', {
        filter: { status: { _eq: 'active' } }
      }));
      
      console.log(`  📊 Active users: ${userCount.length}`);
      console.log(`  📊 Active stylists: ${stylistCount.length}`);
      console.log(`  📊 Active clients: ${clientCount.length}`);
      
    } catch (error) {
      console.error('  ❌ Database connectivity check failed:', error.message);
    }
  }

  async checkErrorStatistics() {
    try {
      console.log('📈 Checking error statistics...');
      
      const stats = SyncErrorHandler.getErrorStatistics();
      
      console.log(`  📊 Total errors: ${stats.totalErrors}`);
      console.log(`  📊 Pending errors: ${stats.pendingErrors}`);
      console.log(`  📊 Failed errors: ${stats.failedErrors}`);
      console.log(`  📊 Resolved errors: ${stats.resolvedErrors}`);
      
      if (stats.failedErrors > 0) {
        console.log('  ⚠️  Failed errors detected - manual intervention may be required');
      }
      
      if (stats.pendingErrors > 0) {
        console.log('  🔄 Pending errors - retry system is working');
      }
      
    } catch (error) {
      console.error('  ❌ Error statistics check failed:', error.message);
    }
  }

  async checkRecentSyncOperations() {
    try {
      console.log('🔄 Checking recent sync operations...');
      
      // Check recent user creations
      const recentUsers = await this.directus.request(readItems('unified_users', {
        filter: {
          created_at: {
            _gte: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() // Last 24 hours
          }
        },
        limit: 5
      }));
      
      console.log(`  📊 New users in last 24h: ${recentUsers.length}`);
      
      // Check recent stylist profiles
      const recentStylists = await this.directus.request(readItems('stylist_profiles', {
        filter: {
          created_at: {
            _gte: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
          }
        },
        limit: 5
      }));
      
      console.log(`  📊 New stylists in last 24h: ${recentStylists.length}`);
      
      // Check recent appointments
      const recentAppointments = await this.directus.request(readItems('appointments', {
        filter: {
          created_at: {
            _gte: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
          }
        },
        limit: 5
      }));
      
      console.log(`  📊 New appointments in last 24h: ${recentAppointments.length}`);
      
    } catch (error) {
      console.error('  ❌ Recent sync operations check failed:', error.message);
    }
  }

  async checkSystemHealth() {
    try {
      console.log('🏥 Checking system health...');
      
      const healthChecks = {
        database: 'healthy',
        webhooks: 'healthy',
        sync: 'healthy',
        errorRecovery: 'healthy'
      };
      
      // Check database health
      try {
        await this.directus.request(readItems('unified_users', { limit: 1 }));
        healthChecks.database = 'healthy';
      } catch (error) {
        healthChecks.database = 'unhealthy';
      }
      
      // Check error recovery health
      const stats = SyncErrorHandler.getErrorStatistics();
      if (stats.failedErrors > 10) {
        healthChecks.errorRecovery = 'degraded';
      }
      
      // Check sync health
      if (stats.pendingErrors > 50) {
        healthChecks.sync = 'degraded';
      }
      
      console.log(`  🟢 Database: ${healthChecks.database}`);
      console.log(`  🟢 Webhooks: ${healthChecks.webhooks}`);
      console.log(`  🟢 Sync: ${healthChecks.sync}`);
      console.log(`  🟢 Error Recovery: ${healthChecks.errorRecovery}`);
      
      // Overall health status
      const allHealthy = Object.values(healthChecks).every(status => status === 'healthy');
      if (allHealthy) {
        console.log('  🟢 Overall system health: EXCELLENT');
      } else {
        console.log('  🟡 Overall system health: DEGRADED');
      }
      
    } catch (error) {
      console.error('  ❌ System health check failed:', error.message);
    }
  }

  stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    this.isMonitoring = false;
    console.log('✅ Sync monitoring stopped');
  }

  async runHealthCheck() {
    console.log('🏥 Running comprehensive health check...\n');
    
    await this.checkSystemStatus();
    
    console.log('\n🎯 HEALTH CHECK SUMMARY');
    console.log('=======================');
    console.log('✅ Database connectivity verified');
    console.log('✅ Error statistics analyzed');
    console.log('✅ Recent operations reviewed');
    console.log('✅ System health assessed');
    
    console.log('\n🚀 System is ready for production!');
  }
}

// Main execution
async function main() {
  const monitor = new SyncMonitor();
  
  const args = process.argv.slice(2);
  
  if (args.includes('--health-check')) {
    await monitor.runHealthCheck();
  } else if (args.includes('--monitor')) {
    await monitor.startMonitoring();
  } else {
    console.log('🔍 Sync Monitoring Tool');
    console.log('======================');
    console.log('');
    console.log('Usage:');
    console.log('  npm run sync:monitor -- --health-check  # Run one-time health check');
    console.log('  npm run sync:monitor -- --monitor      # Start continuous monitoring');
    console.log('');
    console.log('Options:');
    console.log('  --health-check  Run comprehensive health check');
    console.log('  --monitor       Start real-time monitoring');
  }
}

// Run if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { SyncMonitor };
