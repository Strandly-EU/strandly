# Clear All Data Scripts

This directory contains scripts to completely clear all user data from both Clerk and Directus, allowing you to start fresh.

## ⚠️ WARNING

**THESE SCRIPTS WILL PERMANENTLY DELETE ALL DATA!**

- All Clerk users will be deleted
- All Directus user data will be deleted
- This action is **IRREVERSIBLE**
- Use only in **DEVELOPMENT** environments

## Scripts Available

### 1. `clear-all-data.js` - Complete Data Clear
Deletes everything from both Clerk and Directus.

```bash
# Set environment variables
export CLERK_SECRET_KEY="sk_test_your_secret_key_here"
export DIRECTUS_TOKEN="your_directus_token_here"
export DIRECTUS_URL="https://strandly.onrender.com"

# Run the script
node clear-all-data.js
```

### 2. `clear-clerk-users.js` - Clerk Only
Deletes only Clerk users.

```bash
export CLERK_SECRET_KEY="sk_test_your_secret_key_here"
node clear-clerk-users.js
```

### 3. `clear-directus-data.js` - Directus Only
Deletes only Directus user data.

```bash
export DIRECTUS_TOKEN="your_directus_token_here"
export DIRECTUS_URL="https://strandly.onrender.com"
node clear-directus-data.js
```

### 4. `setup-clear-script.js` - Easy Setup
Interactive setup to configure environment variables.

```bash
node setup-clear-script.js
```

## What Gets Deleted

### From Clerk:
- All user accounts
- All user metadata
- All sessions
- All OAuth identities

### From Directus:
- All stylist profiles
- All user profiles  
- All services (except system badges)
- All junction records (stylist-services links)
- All reviews
- All other user-generated content

### What Remains:
- System badge services (for gamification)
- Database schema and structure
- Directus configuration

## Prerequisites

1. **Node.js** installed
2. **Clerk Secret Key** (from Clerk Dashboard → API Keys)
3. **Directus Token** (from Directus Admin → Settings → Access Tokens)
4. **Network access** to both Clerk and Directus APIs

## Getting Your API Keys

### Clerk Secret Key:
1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Select your project
3. Go to "API Keys" in the sidebar
4. Copy the "Secret Key" (starts with `sk_test_` or `sk_live_`)

### Directus Token:
1. Go to your Directus admin panel
2. Go to "Settings" → "Access Tokens"
3. Create a new token with admin permissions
4. Copy the token

## Usage Examples

### Quick Start (Recommended):
```bash
# 1. Run setup
node setup-clear-script.js

# 2. Run clear script
source .env.clear && node clear-all-data.js
```

### Manual Setup:
```bash
# 1. Set environment variables
export CLERK_SECRET_KEY="sk_test_abc123..."
export DIRECTUS_TOKEN="your_token_here"
export DIRECTUS_URL="https://strandly.onrender.com"

# 2. Run clear script
node clear-all-data.js
```

### Step by Step:
```bash
# Clear Directus first
export DIRECTUS_TOKEN="your_token_here"
node clear-directus-data.js

# Then clear Clerk
export CLERK_SECRET_KEY="sk_test_abc123..."
node clear-clerk-users.js
```

## Safety Features

All scripts include:
- **Multiple confirmation prompts** before deletion
- **Detailed logging** of what's being deleted
- **Error handling** for failed deletions
- **Progress indicators** for large datasets

## After Running

Once you've cleared all data:

1. **Your app is completely clean**
2. **You can start fresh** with new user registrations
3. **All stylist profiles are gone** - they'll need to re-register
4. **All services are gone** - stylists will need to re-add them
5. **All reviews are gone** - they'll need to be re-created

## Troubleshooting

### "Permission Denied" Errors:
- Make sure your Clerk secret key has admin permissions
- Make sure your Directus token has admin permissions

### "Network Error" Errors:
- Check your internet connection
- Verify the Directus URL is correct
- Check if Clerk/Directus services are accessible

### "No Users Found" Messages:
- This is normal if you've already cleared the data
- Check your API keys are correct

## Support

If you encounter issues:
1. Check the console output for specific error messages
2. Verify your API keys are correct
3. Ensure you have admin permissions
4. Check network connectivity

Remember: **These scripts are for development only!** Never run them in production.
