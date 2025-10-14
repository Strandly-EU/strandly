import puppeteer from 'puppeteer';
import fs from 'fs';

async function testStylistSignup() {
  console.log('🧪 Starting Stylist Signup Test on Production...');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1280, height: 720 },
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    
    // Enable console logging
    page.on('console', msg => {
      console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
    });

    // Enable network request logging
    page.on('request', request => {
      if (request.url().includes('user_profiles') || request.url().includes('stylist_profiles')) {
        console.log(`🌐 API Request: ${request.method()} ${request.url()}`);
      }
    });

    page.on('response', response => {
      if (response.url().includes('user_profiles') || response.url().includes('stylist_profiles')) {
        console.log(`🌐 API Response: ${response.status()} ${response.url()}`);
      }
    });

    console.log('📍 Step 1: Navigating to homepage...');
    await page.goto('https://strandly-app.onrender.com/', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });

    // Take screenshot of homepage
    await page.screenshot({ path: 'test-screenshots/01-homepage.png' });
    console.log('✅ Homepage loaded successfully');

    console.log('📍 Step 2: Clicking "Join Strandly" button...');
    const joinButton = await page.waitForSelector('text/Join Strandly', { timeout: 10000 });
    await joinButton.click();
    await new Promise(resolve => setTimeout(resolve, 2000));

    await page.screenshot({ path: 'test-screenshots/02-join-page.png' });
    console.log('✅ Join page loaded');

    console.log('📍 Step 3: Clicking "Sign up as a Stylist"...');
    const stylistButton = await page.waitForSelector('text/Sign up as a Stylist', { timeout: 10000 });
    await stylistButton.click();
    await new Promise(resolve => setTimeout(resolve, 2000));

    await page.screenshot({ path: 'test-screenshots/03-stylist-signup.png' });
    console.log('✅ Stylist signup page loaded');

    console.log('📍 Step 4: Filling personal information...');
    
    // Wait for form to load
    await page.waitForSelector('form, input[type="text"]', { timeout: 10000 });
    
    // Find and fill first name field
    const firstNameSelectors = [
      'input[name="first_name"]',
      'input[placeholder*="First Name"]',
      'input[placeholder*="first name"]',
      'input[placeholder*="First name"]'
    ];
    let firstNameField = null;
    for (const selector of firstNameSelectors) {
      try {
        firstNameField = await page.$(selector);
        if (firstNameField) break;
      } catch (e) {}
    }
    if (firstNameField) {
      await firstNameField.type('Test');
      console.log('✅ First name filled');
    } else {
      console.log('⚠️ First name field not found');
    }
    
    // Find and fill last name field
    const lastNameSelectors = [
      'input[name="last_name"]',
      'input[placeholder*="Last Name"]',
      'input[placeholder*="last name"]',
      'input[placeholder*="Last name"]'
    ];
    let lastNameField = null;
    for (const selector of lastNameSelectors) {
      try {
        lastNameField = await page.$(selector);
        if (lastNameField) break;
      } catch (e) {}
    }
    if (lastNameField) {
      await lastNameField.type('Stylist');
      console.log('✅ Last name filled');
    } else {
      console.log('⚠️ Last name field not found');
    }
    
    // Find and fill phone number field
    const phoneSelectors = [
      'input[name="phone_number"]',
      'input[placeholder*="Phone"]',
      'input[placeholder*="phone"]',
      'input[type="tel"]'
    ];
    let phoneField = null;
    for (const selector of phoneSelectors) {
      try {
        phoneField = await page.$(selector);
        if (phoneField) break;
      } catch (e) {}
    }
    if (phoneField) {
      await phoneField.type('+1234567890');
      console.log('✅ Phone number filled');
    } else {
      console.log('⚠️ Phone number field not found');
    }
    
    await page.screenshot({ path: 'test-screenshots/04-personal-info-filled.png' });
    console.log('✅ Personal information filled');

    console.log('📍 Step 5: Clicking "Next" to proceed to bio...');
    
    // Find Next button with multiple selectors
    const nextButtonSelectors = [
      'button:has-text("Next")',
      'button[type="submit"]',
      'button:has-text("next")',
      'button:has-text("Continue")',
      'button:has-text("continue")'
    ];
    let nextButton = null;
    for (const selector of nextButtonSelectors) {
      try {
        nextButton = await page.$(selector);
        if (nextButton) break;
      } catch (e) {}
    }
    
    if (nextButton) {
      await nextButton.click();
      console.log('✅ Next button clicked');
    } else {
      console.log('⚠️ Next button not found, trying to find any button...');
      const anyButton = await page.$('button');
      if (anyButton) {
        await anyButton.click();
        console.log('✅ Clicked first available button');
      } else {
        throw new Error('No button found to click');
      }
    }
    await new Promise(resolve => setTimeout(resolve, 3000));

    await page.screenshot({ path: 'test-screenshots/05-bio-page.png' });
    console.log('✅ Bio page loaded');

    console.log('📍 Step 6: Filling bio information...');
    await page.waitForSelector('input[name="headline"], textarea[name="bio"]', { timeout: 10000 });
    
    // Fill headline
    await page.type('input[name="headline"], input[placeholder*="headline"]', 'Professional Afro Hair Stylist');
    
    // Fill bio
    await page.type('textarea[name="bio"], textarea[placeholder*="bio"]', 'Professional Afro hair stylist with 5+ years of experience specializing in natural hair care, protective styles, and hair health education.');
    
    await page.screenshot({ path: 'test-screenshots/06-bio-filled.png' });
    console.log('✅ Bio information filled');

    console.log('📍 Step 7: Clicking "Next" to proceed to images...');
    const nextButton2 = await page.waitForSelector('button:has-text("Next"), button[type="submit"]', { timeout: 10000 });
    await nextButton2.click();
    await new Promise(resolve => setTimeout(resolve, 3000));

    await page.screenshot({ path: 'test-screenshots/07-images-page.png' });
    console.log('✅ Images page loaded');

    console.log('📍 Step 8: Clicking "Upload & Continue" without uploading images...');
    const uploadButton = await page.waitForSelector('button:has-text("Upload & Continue"), button:has-text("Continue")', { timeout: 10000 });
    await uploadButton.click();
    await new Promise(resolve => setTimeout(resolve, 3000));

    await page.screenshot({ path: 'test-screenshots/08-clerk-signup.png' });
    console.log('✅ Clerk signup page loaded');

    console.log('📍 Step 9: Filling Clerk signup form...');
    await page.waitForSelector('input[name="firstName"], input[placeholder*="First Name"]', { timeout: 10000 });
    
    // Fill Clerk form
    await page.type('input[name="firstName"], input[placeholder*="First Name"]', 'Test');
    await page.type('input[name="lastName"], input[placeholder*="Last Name"]', 'Stylist');
    
    // Generate unique email
    const timestamp = Date.now();
    const email = `test.stylist.${timestamp}@example.com`;
    await page.type('input[name="emailAddress"], input[placeholder*="Email"]', email);
    
    await page.type('input[name="password"], input[placeholder*="Password"]', 'TestPassword123!');
    
    // Check terms checkbox
    const termsCheckbox = await page.waitForSelector('input[type="checkbox"]', { timeout: 10000 });
    await termsCheckbox.click();
    
    await page.screenshot({ path: 'test-screenshots/09-clerk-form-filled.png' });
    console.log('✅ Clerk form filled');

    console.log('📍 Step 10: Clicking "Continue" button...');
    const continueButton = await page.waitForSelector('button:has-text("Continue"), button[type="submit"]', { timeout: 10000 });
    
    // Check if button is disabled
    const isDisabled = await page.evaluate(button => button.disabled, continueButton);
    if (isDisabled) {
      console.log('⚠️ Continue button is disabled - checking for Turnstile issues...');
      await page.screenshot({ path: 'test-screenshots/10-continue-disabled.png' });
      
      // Wait a bit and try again
      await new Promise(resolve => setTimeout(resolve, 5000));
      const isStillDisabled = await page.evaluate(button => button.disabled, continueButton);
      if (isStillDisabled) {
        console.log('❌ Continue button remains disabled - Turnstile issue detected');
        return false;
      }
    }
    
    await continueButton.click();
    await new Promise(resolve => setTimeout(resolve, 5000));

    await page.screenshot({ path: 'test-screenshots/11-after-continue.png' });
    console.log('✅ Continue button clicked');

    console.log('📍 Step 11: Checking for successful signup...');
    const currentUrl = page.url();
    console.log(`Current URL: ${currentUrl}`);
    
    if (currentUrl.includes('/stylist/dashboard')) {
      console.log('✅ SUCCESS: Redirected to stylist dashboard!');
      await page.screenshot({ path: 'test-screenshots/12-dashboard-success.png' });
      return true;
    } else if (currentUrl.includes('/sign-in') || currentUrl.includes('/signup')) {
      console.log('❌ FAILED: Redirected to sign-in page instead of dashboard');
      await page.screenshot({ path: 'test-screenshots/12-signin-redirect.png' });
      return false;
    } else {
      console.log(`⚠️ UNKNOWN: Unexpected redirect to ${currentUrl}`);
      await page.screenshot({ path: 'test-screenshots/12-unknown-redirect.png' });
      return false;
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error);
    try {
      await page.screenshot({ path: 'test-screenshots/error.png' });
    } catch (screenshotError) {
      console.error('Failed to take error screenshot:', screenshotError);
    }
    return false;
  } finally {
    try {
      await browser.close();
    } catch (closeError) {
      console.error('Failed to close browser:', closeError);
    }
  }
}

// Create screenshots directory
if (!fs.existsSync('test-screenshots')) {
  fs.mkdirSync('test-screenshots');
}

// Run the test
testStylistSignup()
  .then(success => {
    if (success) {
      console.log('🎉 Stylist signup test PASSED!');
      process.exit(0);
    } else {
      console.log('💥 Stylist signup test FAILED!');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('💥 Test crashed:', error);
    process.exit(1);
  });
