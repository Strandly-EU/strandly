#!/bin/bash

# Sliplane Deployment Script for Strandly PWA
# This script prepares the project for Sliplane deployment

set -e

echo "🚀 Preparing Strandly PWA for Sliplane deployment..."

# Build the project
echo "📦 Building project..."
npm ci
npm run build

# Verify build output
if [ ! -d "dist" ]; then
    echo "❌ Build failed - dist directory not found"
    exit 1
fi

echo "✅ Build completed successfully"

# Create deployment package
echo "📦 Creating deployment package..."
tar -czf strandly-pwa-deployment.tar.gz dist/ sliplane.json .sliplane.env

echo "🎉 Deployment package created successfully!"
echo "📁 Package: strandly-pwa-deployment.tar.gz"
echo ""
echo "📋 Next steps:"
echo "1. Go to https://sliplane.io"
echo "2. Sign in with your GitHub account"
echo "3. Create a new project called 'strandly-pwa'"
echo "4. Upload the strandly-pwa-deployment.tar.gz file"
echo "5. Configure environment variables in Sliplane dashboard"
echo "6. Deploy your service"
echo ""
echo "🌐 Your app will be available at your Sliplane domain"
