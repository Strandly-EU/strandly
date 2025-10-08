# 🚀 **CLERK-DIRECTUS SYNC DEPLOYMENT GUIDE**

## **📋 OVERVIEW**

This guide provides step-by-step instructions for deploying the unified Clerk-Directus synchronization system.

## **🎯 PREREQUISITES**

- [ ] Directus instance running and accessible
- [ ] Clerk account with webhook access
- [ ] Environment variables configured
- [ ] Database migration permissions

## **📦 PHASE 1: DATABASE SETUP**

### **Step 1.1: Run Database Migration**

```bash
# Run the unified user structure migration
psql -h your-db-host -U your-username -d your-database -f migrations/002-fix-unified-user-relationships.sql
```

### **Step 1.2: Verify Database Structure**

```bash
# Run data validation script
node scripts/validate-and-fix-data.js
```

Expected output:
```
📊 Validating user_profiles table...
   Found X users in user_profiles
✅ All data is valid and properly synchronized!
```

## **📦 PHASE 2: WEBHOOK CONFIGURATION**

### **Step 2.1: Update Clerk Webhook URL**

1. Go to Clerk Dashboard → Webhooks
2. Update webhook URL to: `https://your-domain.com/api/enhanced-clerk-webhook`
3. Enable the following events:
   - `user.created`
   - `user.updated`
   - `user.deleted`
   - `session.created`

### **Step 2.2: Test Webhook**

```bash
# Test webhook with sample data
curl -X POST https://your-domain.com/api/enhanced-clerk-webhook \
  -H "Content-Type: application/json" \
  -H "svix-id: test-id" \
  -H "svix-timestamp: $(date +%s)" \
  -H "svix-signature: test-signature" \
  -d '{"type": "user.created", "data": {"id": "test_001", "email_addresses": [{"email_address": "test@example.com"}], "first_name": "Test", "last_name": "User"}}'
```

## **📦 PHASE 3: APPLICATION DEPLOYMENT**

### **Step 3.1: Update Environment Variables**

```bash
# Required environment variables
VITE_DIRECTUS_URL=https://your-directus-instance.com
CLERK_WEBHOOK_SECRET=your-webhook-secret
DIRECTUS_TOKEN=your-directus-token
```

### **Step 3.2: Deploy Application**

```bash
# Build and deploy
npm run build
npm run deploy
```

### **Step 3.3: Verify Deployment**

```bash
# Run comprehensive tests
node scripts/test-sync-system.js
```

Expected output:
```
🧪 Starting comprehensive sync system tests...
✅ Client user and profile created successfully
✅ Stylist user and profile created successfully
✅ Data validation passed
✅ Error handling test passed
✅ Retry logic configuration verified
✅ Sync status monitoring test passed

🎉 All tests passed! Sync system is working correctly.
```

## **📦 PHASE 4: MONITORING SETUP**

### **Step 4.1: Set Up Sync Status Monitoring**

```bash
# Create sync_status table in Directus
# (This should be done via Directus admin panel)
```

### **Step 4.2: Configure Alerts**

Set up monitoring for:
- Failed sync attempts
- High retry rates
- Orphaned records
- Database connection issues

## **📦 PHASE 5: DATA MIGRATION**

### **Step 5.1: Migrate Existing Users**

```bash
# Run migration script for existing users
node scripts/migrate-existing-users.js
```

### **Step 5.2: Verify Migration**

```bash
# Validate migrated data
node scripts/validate-and-fix-data.js
```

## **🔧 TROUBLESHOOTING**

### **Common Issues**

#### **Issue: Webhook Not Receiving Events**
```bash
# Check webhook logs
tail -f logs/webhook.log

# Verify webhook URL is correct
curl -X GET https://your-domain.com/api/enhanced-clerk-webhook
```

#### **Issue: User Creation Failing**
```bash
# Check Directus logs
tail -f logs/directus.log

# Verify database permissions
node scripts/validate-and-fix-data.js
```

#### **Issue: Profile Creation Failing**
```bash
# Check for missing relationships
node scripts/validate-and-fix-data.js

# Verify user_profiles table exists
psql -h your-db-host -U your-username -d your-database -c "SELECT COUNT(*) FROM user_profiles;"
```

### **Debug Commands**

```bash
# Check sync status
node -e "const { SyncStatusMonitor } = require('./src/lib/sync-status-monitor'); SyncStatusMonitor.getSyncStatistics().then(console.log);"

# Test user creation
node -e "const { UnifiedSyncService } = require('./src/lib/unified-sync-service'); console.log('Sync service loaded');"

# Check database connection
node -e "const { createDirectus, rest } = require('@directus/sdk'); const directus = createDirectus(process.env.VITE_DIRECTUS_URL).with(rest()); directus.request({ method: 'GET', path: '/server/ping' }).then(console.log).catch(console.error);"
```

## **📊 MONITORING DASHBOARD**

### **Key Metrics to Monitor**

1. **Sync Success Rate**: Should be > 95%
2. **Average Sync Time**: Should be < 2 seconds
3. **Failed Syncs**: Should be < 5 per hour
4. **Orphaned Records**: Should be 0
5. **Database Performance**: Query times < 100ms

### **Alert Thresholds**

- Sync success rate < 90%
- Failed syncs > 10 per hour
- Database query time > 500ms
- Webhook response time > 5 seconds

## **🔄 MAINTENANCE**

### **Daily Tasks**

- [ ] Check sync status dashboard
- [ ] Review failed syncs
- [ ] Monitor database performance

### **Weekly Tasks**

- [ ] Run data validation script
- [ ] Clean up old sync status records
- [ ] Review error logs

### **Monthly Tasks**

- [ ] Update dependencies
- [ ] Review and optimize database queries
- [ ] Backup sync status data

## **🚨 ROLLBACK PLAN**

If issues occur, follow these steps:

1. **Immediate**: Disable webhook in Clerk dashboard
2. **Short-term**: Revert to previous webhook implementation
3. **Long-term**: Fix issues and re-deploy

### **Rollback Commands**

```bash
# Disable webhook
curl -X PATCH https://api.clerk.com/v1/webhooks/your-webhook-id \
  -H "Authorization: Bearer your-clerk-secret-key" \
  -d '{"enabled": false}'

# Revert to old webhook
git checkout HEAD~1 -- api/clerk-webhook.js
npm run deploy
```

## **✅ DEPLOYMENT CHECKLIST**

- [ ] Database migration completed
- [ ] Webhook URL updated in Clerk
- [ ] Environment variables configured
- [ ] Application deployed
- [ ] Tests passing
- [ ] Monitoring configured
- [ ] Alerts set up
- [ ] Documentation updated
- [ ] Team notified

## **📞 SUPPORT**

For issues or questions:
- Check logs first
- Run validation scripts
- Review this guide
- Contact development team

---

**🎉 Congratulations! Your Clerk-Directus sync system is now deployed and ready to handle user synchronization reliably.**

