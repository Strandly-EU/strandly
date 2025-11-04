# Clerk Localhost Development Setup

## ⚠️ Important: Production Keys Don't Work on Localhost

**Problem**: Production Clerk keys (`pk_live_...`) only work on production domains (`strandlyeu.com`). They **cannot** be used on `localhost` or `127.0.0.1`.

**Error you'll see**:
```
Clerk: Production Keys are only allowed for domain "strandlyeu.com". 
API Error: The Request HTTP Origin header must be equal to or a subdomain of the requesting URL.
```

## ✅ Solution: Use Test Key for Localhost

### Step 1: Get Your Test Key

1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Select your **Development** application (not Production)
3. Navigate to **API Keys**
4. Copy the **Publishable Key** (starts with `pk_test_...`)

### Step 2: Create `.env.local` File

In the `strandly/` directory, create a file named `.env.local`:

```bash
# Clerk Publishable Key for Local Development
# This will override the production key in vite.config.ts when running locally
VITE_CLERK_PUBLISHABLE_KEY=pk_test_YOUR_TEST_KEY_HERE
```

**Important**: 
- `.env.local` is gitignored - it won't be committed to Git
- Use your **test/development** Clerk key here
- The production key (`pk_live_...`) will still be used in production builds

### Step 3: Restart Dev Server

After creating `.env.local`:
1. Stop the dev server (Ctrl+C)
2. Restart: `npm run dev` or `npm run start:dev`
3. Clerk should now work on `localhost:8083`

## 🔍 Verification

After setup, you should see in the console:
```
⚠️ Clerk Development Mode: Using test key - "Development mode" badge will appear
```

Instead of:
```
❌ Clerk: Production Keys are only allowed for domain "strandlyeu.com"
```

## 📋 Quick Reference

| Environment | Key Type | Domain | Key Format |
|------------|----------|--------|------------|
| **Localhost** | Test Key | `localhost`, `127.0.0.1` | `pk_test_...` |
| **Production** | Production Key | `strandlyeu.com`, `app.strandlyeu.com` | `pk_live_...` |

## 🚀 Production vs Development

- **Development/Test Key** (`pk_test_...`):
  - ✅ Works on localhost
  - ✅ Works on any domain
  - ⚠️ Shows "Development mode" badge
  - ⚠️ Limited features for testing

- **Production Key** (`pk_live_...`):
  - ✅ Full production features
  - ✅ No "Development mode" badge
  - ❌ **Only works on production domains** (`strandlyeu.com`)

## 💡 Alternative: Use ngrok for Production Key Testing

If you need to test with production keys on localhost:

1. Use ngrok to create a tunnel: `ngrok http 8083`
2. Configure the ngrok domain in Clerk Dashboard → Domains
3. Access your app via the ngrok URL (e.g., `https://xxx.ngrok.io`)

But this is **not recommended** - it's better to use test keys for local development.



