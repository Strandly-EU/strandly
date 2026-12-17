#!/bin/bash

# Firebase Deployment Script for Strandly
# This script deploys the PWA and Functions to Firebase

set -e

echo "🚀 Starting Firebase deployment for Strandly..."

# Check if user is logged in to Firebase
echo "📋 Checking Firebase login status..."
firebase projects:list > /dev/null 2>&1 || {
  echo "❌ Please login to Firebase first:"
  echo "   firebase login"
  exit 1
}

# Navigate to project directory
cd "$(dirname "$0")"
PROJECT_DIR=$(pwd)
FUNCTIONS_DIR="$PROJECT_DIR/functions"

echo "📁 Project directory: $PROJECT_DIR"
echo "📁 Functions directory: $FUNCTIONS_DIR"

# Check if .env exists in functions
if [ ! -f "$FUNCTIONS_DIR/.env" ]; then
  echo "⚠️  Warning: functions/.env not found"
  echo "   Copy functions/.env.example to functions/.env and fill in your values"
  echo "   Or set environment variables in Firebase Console"
  read -p "Continue anyway? (y/n) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi

# Build the PWA
echo "🔨 Building PWA..."
npm run build || {
  echo "❌ Build failed"
  exit 1
}

# Build functions
echo "🔨 Building Functions..."
cd "$FUNCTIONS_DIR"
npm run build || {
  echo "❌ Functions build failed"
  exit 1
}
cd "$PROJECT_DIR"

# Deploy functions first
echo "📦 Deploying Firebase Functions..."
firebase deploy --only functions || {
  echo "❌ Functions deployment failed"
  exit 1
}

# Deploy hosting
echo "📦 Deploying Firebase Hosting..."
firebase deploy --only hosting || {
  echo "❌ Hosting deployment failed"
  exit 1
}

echo "✅ Deployment complete!"
echo ""
echo "📝 Next steps:"
echo "   1. Configure custom domain in Firebase Console"
echo "   2. Update Clerk webhook URL to new function URL"
echo "   3. Update Stripe webhook URL to new function URL"
echo "   4. Update DNS records for app.strandlyeu.com"
echo "   5. Test all endpoints"
echo ""
echo "🔗 Function URLs (check Firebase Console for actual URLs):"
echo "   - Clerk Webhook: https://europe-west1-PROJECT_ID.cloudfunctions.net/clerkWebhook"
echo "   - Stripe API: https://europe-west1-PROJECT_ID.cloudfunctions.net/stripeApi"
echo "   - Stripe Webhook: https://europe-west1-PROJECT_ID.cloudfunctions.net/stripeWebhook"
echo "   - Health: https://europe-west1-PROJECT_ID.cloudfunctions.net/health"
