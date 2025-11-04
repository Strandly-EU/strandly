#!/bin/bash

# Production Deployment Script for Strandly PWA
# This script builds and deploys the application using Docker

set -e

echo "🚀 Starting Strandly PWA Production Deployment..."

# Check if required files exist
if [ ! -f "Dockerfile.prod" ]; then
    echo "❌ Dockerfile.prod not found!"
    exit 1
fi

if [ ! -f "nginx.conf" ]; then
    echo "❌ nginx.conf not found!"
    exit 1
fi

# Build the Docker image
echo "📦 Building Docker image..."
docker build -f Dockerfile.prod -t strandly-pwa:latest .

# Check if build was successful
if [ $? -eq 0 ]; then
    echo "✅ Docker image built successfully!"
else
    echo "❌ Docker build failed!"
    exit 1
fi

# Run the container
echo "🏃 Starting container..."
docker run -d \
    --name strandly-pwa \
    -p 80:80 \
    --restart unless-stopped \
    strandly-pwa:latest

# Check if container started successfully
if [ $? -eq 0 ]; then
    echo "✅ Container started successfully!"
    echo "🌐 Application is now running on port 80"
    echo "🔗 Access your app at: http://localhost"
else
    echo "❌ Failed to start container!"
    exit 1
fi

# Show container status
echo "📊 Container Status:"
docker ps | grep strandly-pwa

echo "🎉 Deployment completed successfully!"
echo ""
echo "📝 Useful commands:"
echo "  - View logs: docker logs strandly-pwa"
echo "  - Stop container: docker stop strandly-pwa"
echo "  - Remove container: docker rm strandly-pwa"
echo "  - Remove image: docker rmi strandly-pwa:latest"



