#!/bin/bash

# Google Calendar Booking Integration Test Runner
# This script sets up and runs comprehensive tests for the booking and calendar integration

echo "🎯 Starting Google Calendar Booking Integration Tests"
echo "=================================================="

# Create test directories
mkdir -p test-screenshots
mkdir -p test-results

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing test dependencies..."
    npm install playwright @playwright/test
    npx playwright install
fi

# Set environment variables for testing
export HEADLESS=false
export DEBUG=pw:api
export TEST_BASE_URL=https://strandly.onrender.com

echo "🔧 Test Configuration:"
echo "  - Base URL: $TEST_BASE_URL"
echo "  - Headless: $HEADLESS"
echo "  - Debug Mode: $DEBUG"
echo ""

# Run the main test suite
echo "🚀 Running main test suite..."
node test-google-calendar-booking.js

# Run Playwright tests
echo ""
echo "🎭 Running Playwright tests..."
npx playwright test tests/calendar-integration.spec.js --headed

# Generate test report
echo ""
echo "📊 Generating test report..."
npx playwright show-report

echo ""
echo "✅ Test execution completed!"
echo "📁 Check test-screenshots/ for failure screenshots"
echo "📁 Check test-results/ for detailed reports"
