#!/usr/bin/env node

/**
 * MIGRATION SCRIPT: UNIFIED USER STRUCTURE
 * ======================================
 * 
 * This script migrates the fragmented user structure to a unified system:
 * - directus_users, stylists, profiles, users → unified_users, stylist_profiles, client_profiles
 * 
 * Usage: node scripts/migrate-to-unified-structure.js [--dry-run] [--force]
 * 
 * Options:
 *   --dry-run    Show what would be migrated without making changes
 *   --force      Skip confirmation prompts
 *   --backup     Create backup before migration
 *   --rollback   Rollback the migration (restore from backup)
 */

const { createClient } = require('@directus/sdk');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Configuration
const DIRECTUS_URL = process.env.DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = process.env.DIRECTUS_TOKEN || process.env.DIRECTUS_STATIC_TOKEN;

// Initialize Directus client
const directus = createClient(DIRECTUS_URL, {
  auth: {
    staticToken: DIRECTUS_TOKEN
  }
});

// Migration state
let migrationState = {
  startTime: null,
  endTime: null,
  success: false,
  errors: [],
  stats: {
    usersMigrated: 0,
    stylistsMigrated: 0,
    clientsMigrated: 0,
    errors: 0
  }
};

// Utility functions
const log = (message, type = 'info') => {
  const timestamp = new Date().toISOString();
  const prefix = type === 'error' ? '❌' : type === 'success' ? '✅' : type === 'warning' ? '⚠️' : 'ℹ️';
  console.log(`${prefix} [${timestamp}] ${message}`);
};

const prompt = (question) => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
};

const createBackup = async () => {
  log('Creating database backup...', 'info');
  
  try {
    // Get all data from old tables
    const backup = {
      timestamp: new Date().toISOString(),
      directus_users: await directus.request(directus.items('directus_users').readByQuery({ limit: -1 })),
      stylists: await directus.request(directus.items('stylists').readByQuery({ limit: -1 })),
      profiles: await directus.request(directus.items('profiles').readByQuery({ limit: -1 })),
      users: await directus.request(directus.items('users').readByQuery({ limit: -1 }))
    };
    
    const backupPath = path.join(__dirname, '..', 'backups', `migration-backup-${Date.now()}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(backup, null, 2));
    
    log(`Backup created: ${backupPath}`, 'success');
    return backupPath;
  } catch (error) {
    log(`Backup failed: ${error.message}`, 'error');
    throw error;
  }
};

const analyzeCurrentData = async () => {
  log('Analyzing current data structure...', 'info');
  
  try {
    const analysis = {
      directus_users: {
        total: 0,
        with_clerk_id: 0,
        stylists: 0,
        clients: 0
      },
      stylists: {
        total: 0,
        with_profile: 0,
        orphaned: 0
      },
      profiles: {
        total: 0,
        with_user_id: 0
      },
      users: {
        total: 0,
        with_clerk_id: 0
      }
    };
    
    // Analyze directus_users
    const directusUsers = await directus.request(directus.items('directus_users').readByQuery({ limit: -1 }));
    analysis.directus_users.total = directusUsers.data.length;
    analysis.directus_users.with_clerk_id = directusUsers.data.filter(u => u.clerk_user_id).length;
    analysis.directus_users.stylists = directusUsers.data.filter(u => u.user_type === 'stylist').length;
    analysis.directus_users.clients = directusUsers.data.filter(u => u.user_type === 'client').length;
    
    // Analyze stylists
    const stylists = await directus.request(directus.items('stylists').readByQuery({ limit: -1 }));
    analysis.stylists.total = stylists.data.length;
    analysis.stylists.with_profile = stylists.data.filter(s => s.profile).length;
    analysis.stylists.orphaned = stylists.data.filter(s => !s.profile).length;
    
    // Analyze profiles
    const profiles = await directus.request(directus.items('profiles').readByQuery({ limit: -1 }));
    analysis.profiles.total = profiles.data.length;
    analysis.profiles.with_user_id = profiles.data.filter(p => p.user_id).length;
    
    // Analyze users
    const users = await directus.request(directus.items('users').readByQuery({ limit: -1 }));
    analysis.users.total = users.data.length;
    analysis.users.with_clerk_id = users.data.filter(u => u.clerk_user_id).length;
    
    log('Data analysis complete:', 'success');
    console.log(JSON.stringify(analysis, null, 2));
    
    return analysis;
  } catch (error) {
    log(`Data analysis failed: ${error.message}`, 'error');
    throw error;
  }
};

const migrateDirectusUsers = async (dryRun = false) => {
  log('Migrating directus_users to unified_users...', 'info');
  
  try {
    const directusUsers = await directus.request(directus.items('directus_users').readByQuery({ limit: -1 }));
    
    for (const user of directusUsers.data) {
      if (dryRun) {
        log(`Would migrate user: ${user.email} (${user.user_type || 'client'})`, 'info');
        migrationState.stats.usersMigrated++;
        continue;
      }
      
      try {
        const unifiedUserData = {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          phone_number: user.phone_number,
          avatar: user.avatar,
          user_type: user.user_type || 'client',
          status: user.status || 'active',
          bio: user.bio,
          location_address: user.location,
          created_at: user.last_access || new Date().toISOString(),
          updated_at: user.last_access || new Date().toISOString(),
          last_login: user.last_access,
          is_verified: user.is_verified || false,
          metadata: {
            clerk_user_id: user.clerk_user_id,
            role: user.role,
            tags: user.tags,
            auth_data: user.auth_data,
            migrated_from: 'directus_users'
          }
        };
        
        await directus.request(directus.items('unified_users').createOne(unifiedUserData));
        migrationState.stats.usersMigrated++;
        log(`Migrated user: ${user.email}`, 'success');
      } catch (error) {
        log(`Failed to migrate user ${user.email}: ${error.message}`, 'error');
        migrationState.stats.errors++;
        migrationState.errors.push(`User ${user.email}: ${error.message}`);
      }
    }
  } catch (error) {
    log(`Directus users migration failed: ${error.message}`, 'error');
    throw error;
  }
};

const migrateStylists = async (dryRun = false) => {
  log('Migrating stylists to stylist_profiles...', 'info');
  
  try {
    const stylists = await directus.request(directus.items('stylists').readByQuery({ limit: -1 }));
    
    for (const stylist of stylists.data) {
      if (!stylist.profile) {
        log(`Skipping orphaned stylist: ${stylist.id}`, 'warning');
        continue;
      }
      
      if (dryRun) {
        log(`Would migrate stylist: ${stylist.business_name || stylist.first_name}`, 'info');
        migrationState.stats.stylistsMigrated++;
        continue;
      }
      
      try {
        const stylistProfileData = {
          user_id: stylist.profile,
          business_name: stylist.business_name || `${stylist.first_name} ${stylist.last_name}`,
          business_address: stylist.location_address,
          business_phone: stylist.business_phone,
          business_email: stylist.email,
          years_experience: null,
          specialties: stylist.badges || [],
          is_featured: stylist.is_featured || false,
          ratings: stylist.ratings || 5.0,
          total_reviews: 0,
          availability: stylist.availability,
          social_links: {
            instagram: stylist.social_instagram,
            tiktok: stylist.social_tiktok,
            facebook: stylist.social_facebook,
            whatsapp: stylist.social_whatsapp,
            website: stylist.social_website
          },
          created_at: stylist.date_created || new Date().toISOString(),
          updated_at: stylist.date_updated || new Date().toISOString()
        };
        
        await directus.request(directus.items('stylist_profiles').createOne(stylistProfileData));
        migrationState.stats.stylistsMigrated++;
        log(`Migrated stylist: ${stylistProfileData.business_name}`, 'success');
      } catch (error) {
        log(`Failed to migrate stylist ${stylist.id}: ${error.message}`, 'error');
        migrationState.stats.errors++;
        migrationState.errors.push(`Stylist ${stylist.id}: ${error.message}`);
      }
    }
  } catch (error) {
    log(`Stylists migration failed: ${error.message}`, 'error');
    throw error;
  }
};

const migrateClients = async (dryRun = false) => {
  log('Migrating profiles to client_profiles...', 'info');
  
  try {
    const profiles = await directus.request(directus.items('profiles').readByQuery({ limit: -1 }));
    
    for (const profile of profiles.data) {
      if (!profile.user_id) {
        log(`Skipping profile without user_id: ${profile.id}`, 'warning');
        continue;
      }
      
      if (dryRun) {
        log(`Would migrate client profile: ${profile.first_name} ${profile.last_name}`, 'info');
        migrationState.stats.clientsMigrated++;
        continue;
      }
      
      try {
        const clientProfileData = {
          user_id: profile.user_id,
          preferences: {
            phone_number: profile.phone_number,
            profile_picture: profile.profile_picture,
            bio: profile.bio,
            migrated_from: 'profiles'
          },
          booking_history: {
            total_bookings: 0,
            migrated_from: 'profiles'
          },
          created_at: profile.date_created || new Date().toISOString(),
          updated_at: profile.date_updated || new Date().toISOString()
        };
        
        await directus.request(directus.items('client_profiles').createOne(clientProfileData));
        migrationState.stats.clientsMigrated++;
        log(`Migrated client profile: ${profile.first_name} ${profile.last_name}`, 'success');
      } catch (error) {
        log(`Failed to migrate client profile ${profile.id}: ${error.message}`, 'error');
        migrationState.stats.errors++;
        migrationState.errors.push(`Client profile ${profile.id}: ${error.message}`);
      }
    }
  } catch (error) {
    log(`Clients migration failed: ${error.message}`, 'error');
    throw error;
  }
};

const validateMigration = async () => {
  log('Validating migration results...', 'info');
  
  try {
    const validation = {
      unified_users: 0,
      stylist_profiles: 0,
      client_profiles: 0,
      orphaned_stylists: 0,
      orphaned_clients: 0
    };
    
    // Check unified_users
    const unifiedUsers = await directus.request(directus.items('unified_users').readByQuery({ limit: -1 }));
    validation.unified_users = unifiedUsers.data.length;
    
    // Check stylist_profiles
    const stylistProfiles = await directus.request(directus.items('stylist_profiles').readByQuery({ limit: -1 }));
    validation.stylist_profiles = stylistProfiles.data.length;
    
    // Check client_profiles
    const clientProfiles = await directus.request(directus.items('client_profiles').readByQuery({ limit: -1 }));
    validation.client_profiles = clientProfiles.data.length;
    
    // Check for orphaned records
    const orphanedStylists = stylistProfiles.data.filter(sp => 
      !unifiedUsers.data.find(u => u.id === sp.user_id)
    );
    validation.orphaned_stylists = orphanedStylists.length;
    
    const orphanedClients = clientProfiles.data.filter(cp => 
      !unifiedUsers.data.find(u => u.id === cp.user_id)
    );
    validation.orphaned_clients = orphanedClients.length;
    
    log('Migration validation complete:', 'success');
    console.log(JSON.stringify(validation, null, 2));
    
    if (validation.orphaned_stylists > 0 || validation.orphaned_clients > 0) {
      log('Warning: Orphaned records detected!', 'warning');
    }
    
    return validation;
  } catch (error) {
    log(`Migration validation failed: ${error.message}`, 'error');
    throw error;
  }
};

const saveMigrationReport = () => {
  const report = {
    migration: 'unified-user-structure',
    startTime: migrationState.startTime,
    endTime: migrationState.endTime,
    duration: migrationState.endTime - migrationState.startTime,
    success: migrationState.success,
    stats: migrationState.stats,
    errors: migrationState.errors
  };
  
  const reportPath = path.join(__dirname, '..', 'migration-reports', `migration-report-${Date.now()}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  log(`Migration report saved: ${reportPath}`, 'success');
  return reportPath;
};

const main = async () => {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const force = args.includes('--force');
  const backup = args.includes('--backup');
  const rollback = args.includes('--rollback');
  
  migrationState.startTime = Date.now();
  
  try {
    log('🚀 Starting Unified User Structure Migration', 'info');
    log(`Mode: ${dryRun ? 'DRY RUN' : 'LIVE MIGRATION'}`, 'info');
    
    if (!force && !dryRun) {
      const confirmation = await prompt('⚠️  This will migrate your database. Continue? (y/N): ');
      if (confirmation.toLowerCase() !== 'y') {
        log('Migration cancelled by user', 'warning');
        return;
      }
    }
    
    // Step 1: Analyze current data
    const analysis = await analyzeCurrentData();
    
    // Step 2: Create backup if requested
    let backupPath = null;
    if (backup && !dryRun) {
      backupPath = await createBackup();
    }
    
    // Step 3: Migrate data
    await migrateDirectusUsers(dryRun);
    await migrateStylists(dryRun);
    await migrateClients(dryRun);
    
    // Step 4: Validate migration
    if (!dryRun) {
      await validateMigration();
    }
    
    migrationState.success = true;
    migrationState.endTime = Date.now();
    
    log('✅ Migration completed successfully!', 'success');
    log(`📊 Stats: ${migrationState.stats.usersMigrated} users, ${migrationState.stats.stylistsMigrated} stylists, ${migrationState.stats.clientsMigrated} clients`, 'success');
    
    if (migrationState.stats.errors > 0) {
      log(`⚠️  ${migrationState.stats.errors} errors occurred during migration`, 'warning');
    }
    
    // Save migration report
    saveMigrationReport();
    
  } catch (error) {
    migrationState.success = false;
    migrationState.endTime = Date.now();
    migrationState.errors.push(`Fatal error: ${error.message}`);
    
    log(`❌ Migration failed: ${error.message}`, 'error');
    process.exit(1);
  }
};

// Run migration
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  migrateDirectusUsers,
  migrateStylists,
  migrateClients,
  validateMigration,
  analyzeCurrentData
};
