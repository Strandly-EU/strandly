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

# Create deployment package for containerized deployment
echo "📦 Creating deployment package..."
tar -czf strandly-pwa-deployment.tar.gz Dockerfile nginx.conf sliplane.json .sliplane.env package*.json src/ public/ index.html vite.config.ts tailwind.config.ts tsconfig*.json postcss.config.js

echo "🎉 Containerized deployment package created successfully!"
echo "📁 Package: strandly-pwa-deployment.tar.gz"
echo ""
echo "📋 Next steps:"
echo "1. Go to https://sliplane.io"
echo "2. Sign in with your GitHub account"
echo "3. Create a new Server (if you don't have one)"
echo "4. Create a new Service called 'strandly-pwa'"
echo "5. Upload the strandly-pwa-deployment.tar.gz file"
echo "6. Configure environment variables in Sliplane dashboard"
echo "7. Deploy your containerized service"
echo ""
echo "🌐 Your app will be available at your Sliplane domain"
