#!/bin/bash

# Production Deployment Script for Strandly PWA

set -e

echo "🚀 Starting Strandly PWA Production Deployment..."

# Load environment variables from .env if it exists
if [ -f ".env" ]; then
    echo "Loading environment variables from .env..."
    # Export variables, ignoring comments and empty lines
    export $(grep -v '^#' .env | xargs)
fi

# Check if required files exist
if [ ! -f "Dockerfile.prod" ]; then
    echo "❌ Dockerfile.prod not found!"
    exit 1
fi

if [ ! -f "nginx.conf" ]; then
    echo "❌ nginx.conf not found!"
    exit 1
fi

# Build the Docker image with environment variables
echo "📦 Building Docker image..."
docker build -f Dockerfile.prod -t strandly-pwa:latest \
    --build-arg VITE_CLERK_PUBLISHABLE_KEY=$VITE_CLERK_PUBLISHABLE_KEY \
    --build-arg VITE_DIRECTUS_URL=$VITE_DIRECTUS_URL \
    --build-arg VITE_DIRECTUS_TOKEN=$VITE_DIRECTUS_TOKEN \
    --build-arg VITE_DIRECTUS_STATIC_TOKEN=$VITE_DIRECTUS_STATIC_TOKEN \
    --build-arg VITE_GOOGLE_MAPS_API_KEY=$VITE_GOOGLE_MAPS_API_KEY \
    --build-arg VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID \
    --build-arg VITE_STRIPE_PUBLISHABLE_KEY=$VITE_STRIPE_PUBLISHABLE_KEY \
    --build-arg VITE_STRIPE_SERVER_URL=$VITE_STRIPE_SERVER_URL \
    .

# Cleanup existing container if it exists
if [ "$(docker ps -aq -f name=strandly-pwa)" ]; then
    echo "Stopping and removing existing container..."
    docker stop strandly-pwa || true
    docker rm strandly-pwa || true
fi

# Run the container
echo "🏃 Starting container..."
# Mapping host port 10005 to container port 10000 as required by host Nginx config
docker run -d \
    --name strandly-pwa \
    -p 10005:10000 \
    --restart unless-stopped \
    strandly-pwa:latest

# Check if container started successfully
if [ $? -eq 0 ]; then
    echo "✅ Container started successfully!"
    echo "🌐 Application should now be accessible via Nginx at app.strandlyeu.com"
else
    echo "❌ Failed to start container!"
    exit 1
fi

echo "🎉 Deployment completed successfully!"
echo ""
echo "📝 Useful commands:"
echo "  - View logs: docker logs strandly-pwa"
echo "  - Stop container: docker stop strandly-pwa"
echo "  - Remove container: docker rm strandly-pwa"
