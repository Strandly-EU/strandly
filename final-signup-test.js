import puppeteer from 'puppeteer';
import fs from 'fs';

async function testStylistSignup() {
  console.log('🧪 Starting Final Stylist Signup Test on Production...');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1280, height: 720 },
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  let page;
  try {
    page = await browser.newPage();
    
    // Enable console logging for important messages
    page.on('console', msg => {
      const text = msg.text();
      if (msg.type() === 'error' || 
          text.includes('Turnstile') || 
          text.includes('user_profiles') ||
          text.includes('StylistAuthContext') ||
          text.includes('Continue button') ||
          text.includes('signup')) {
        console.log(`[${msg.type().toUpperCase()}] ${text}`);
      }
    });

    console.log('📍 Step 1: Navigating to homepage...');
    await page.goto('https://strandly-app.onrender.com/', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    console.log('✅ Homepage loaded');

    console.log('📍 Step 2: Clicking "Join Strandly"...');
    await page.click('text/Join Strandly');
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log('✅ Join page loaded');

    console.log('📍 Step 3: Clicking "Sign up as a Stylist"...');
    await page.click('text/Sign up as a Stylist');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Stylist signup page loaded');

    console.log('📍 Step 4: Filling personal information...');
    // Fill form fields using the correct selectors
    await page.type('input[name="first_name"]', 'Test');
    await page.type('input[name="last_name"]', 'Stylist');
    await page.type('input[type="tel"]', '+1234567890');
    console.log('✅ Personal info filled');

    console.log('📍 Step 5: Clicking Next...');
    await page.click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Bio page loaded');

    console.log('📍 Step 6: Filling bio information...');
    // Wait for bio form to load
    await page.waitForSelector('input[placeholder*="headline"], textarea[placeholder*="bio"]', { timeout: 10000 });
    
    // Fill headline
    const headlineInput = await page.$('input[placeholder*="headline"]');
    if (headlineInput) {
      await headlineInput.type('Professional Afro Hair Stylist');
      console.log('✅ Headline filled');
    }
    
    // Fill bio
    const bioTextarea = await page.$('textarea[placeholder*="bio"]');
    if (bioTextarea) {
      await bioTextarea.type('Professional Afro hair stylist with 5+ years of experience specializing in natural hair care, protective styles, and hair health education.');
      console.log('✅ Bio filled');
    }
    
    console.log('✅ Bio information filled');

    console.log('📍 Step 7: Clicking Next to images...');
    await page.click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Images page loaded');

    console.log('📍 Step 8: Clicking Upload & Continue...');
    // Find button by text content
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const uploadButton = buttons.find(btn => btn.textContent.includes('Upload & Continue'));
      if (uploadButton) uploadButton.click();
    });
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Clerk signup page loaded');

    console.log('📍 Step 9: Filling Clerk signup form...');
    const email = `test.stylist.${Date.now()}@example.com`;
    
    // Wait for Clerk form to load
    await page.waitForSelector('input[placeholder*="First"], input[placeholder*="Email"]', { timeout: 10000 });
    
    // Fill Clerk form fields
    await page.type('input[placeholder*="First"]', 'Test');
    await page.type('input[placeholder*="Last"]', 'Stylist');
    await page.type('input[placeholder*="Email"]', email);
    await page.type('input[placeholder*="Password"]', 'TestPassword123!');
    
    // Check terms checkbox
    await page.click('input[type="checkbox"]');
    console.log('✅ Clerk form filled');

    console.log('📍 Step 10: Checking Continue button status...');
    // Find Continue button by text content
    const continueButton = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(btn => btn.textContent.includes('Continue'));
    });
    
    if (continueButton && await continueButton.evaluate(btn => btn !== null)) {
      const isDisabled = await page.evaluate(button => button.disabled, continueButton);
      console.log(`Continue button disabled: ${isDisabled}`);
      
      if (isDisabled) {
        console.log('⚠️ Continue button is disabled - checking for Turnstile issues...');
        
        // Wait and check again
        await new Promise(resolve => setTimeout(resolve, 5000));
        const isStillDisabled = await page.evaluate(button => button.disabled, continueButton);
        console.log(`Continue button still disabled after wait: ${isStillDisabled}`);
        
        if (isStillDisabled) {
          console.log('❌ Continue button remains disabled - Turnstile issue detected');
          return { 
            success: false, 
            issue: 'Continue button disabled - Turnstile issue',
            step: 'Clerk signup form'
          };
        }
      }
      
      console.log('📍 Step 11: Clicking Continue...');
      await continueButton.click();
      console.log('✅ Continue button clicked');
      
      // Wait for navigation
      await new Promise(resolve => setTimeout(resolve, 8000));
      
      const currentUrl = page.url();
      console.log(`Current URL after signup: ${currentUrl}`);
      
      if (currentUrl.includes('/stylist/dashboard')) {
        console.log('✅ SUCCESS: Redirected to stylist dashboard!');
        return { 
          success: true, 
          url: currentUrl,
          message: 'Stylist signup completed successfully'
        };
      } else if (currentUrl.includes('/sign-in') || currentUrl.includes('/signup')) {
        console.log('❌ FAILED: Redirected to sign-in page instead of dashboard');
        return { 
          success: false, 
          issue: 'Redirected to sign-in instead of dashboard', 
          url: currentUrl,
          step: 'Post-signup redirect'
        };
      } else {
        console.log(`⚠️ UNKNOWN: Redirected to ${currentUrl}`);
        return { 
          success: false, 
          issue: 'Unexpected redirect', 
          url: currentUrl,
          step: 'Post-signup redirect'
        };
      }
    } else {
      console.log('❌ Continue button not found');
      return { 
        success: false, 
        issue: 'Continue button not found',
        step: 'Clerk signup form'
      };
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    return { 
      success: false, 
      issue: error.message,
      step: 'Unknown'
    };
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
  .then(result => {
    console.log('\n🎯 TEST RESULTS:');
    console.log(`Success: ${result.success}`);
    if (result.issue) {
      console.log(`Issue: ${result.issue}`);
    }
    if (result.step) {
      console.log(`Failed at step: ${result.step}`);
    }
    if (result.url) {
      console.log(`Final URL: ${result.url}`);
    }
    if (result.message) {
      console.log(`Message: ${result.message}`);
    }
    
    if (result.success) {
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
