import puppeteer from 'puppeteer';
import fs from 'fs';

async function testStylistSignup() {
  console.log('🧪 Starting Simple Stylist Signup Test on Production...');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1280, height: 720 },
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  let page;
  try {
    page = await browser.newPage();
    
    // Enable console logging
    page.on('console', msg => {
      if (msg.type() === 'error' || msg.text().includes('Turnstile') || msg.text().includes('user_profiles')) {
        console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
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
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log('✅ Stylist signup page loaded');

    console.log('📍 Step 4: Filling personal information...');
    // Fill form fields
    await page.type('input[placeholder*="First"]', 'Test');
    await page.type('input[placeholder*="Last"]', 'Stylist');
    await page.type('input[placeholder*="Phone"]', '+1234567890');
    console.log('✅ Personal info filled');

    console.log('📍 Step 5: Clicking Next...');
    await page.click('button:has-text("Next")');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Bio page loaded');

    console.log('📍 Step 6: Filling bio...');
    await page.type('input[placeholder*="headline"]', 'Professional Afro Hair Stylist');
    await page.type('textarea[placeholder*="bio"]', 'Professional stylist with 5+ years experience');
    console.log('✅ Bio filled');

    console.log('📍 Step 7: Clicking Next to images...');
    await page.click('button:has-text("Next")');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Images page loaded');

    console.log('📍 Step 8: Clicking Upload & Continue...');
    await page.click('button:has-text("Upload & Continue")');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Clerk signup page loaded');

    console.log('📍 Step 9: Filling Clerk form...');
    const email = `test.stylist.${Date.now()}@example.com`;
    await page.type('input[placeholder*="First"]', 'Test');
    await page.type('input[placeholder*="Last"]', 'Stylist');
    await page.type('input[placeholder*="Email"]', email);
    await page.type('input[placeholder*="Password"]', 'TestPassword123!');
    
    // Check terms checkbox
    await page.click('input[type="checkbox"]');
    console.log('✅ Clerk form filled');

    console.log('📍 Step 10: Checking Continue button...');
    const continueButton = await page.$('button:has-text("Continue")');
    if (continueButton) {
      const isDisabled = await page.evaluate(button => button.disabled, continueButton);
      console.log(`Continue button disabled: ${isDisabled}`);
      
      if (isDisabled) {
        console.log('⚠️ Continue button is disabled - checking for Turnstile issues...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        const isStillDisabled = await page.evaluate(button => button.disabled, continueButton);
        console.log(`Continue button still disabled after wait: ${isStillDisabled}`);
        
        if (isStillDisabled) {
          console.log('❌ Continue button remains disabled - Turnstile issue detected');
          return { success: false, issue: 'Continue button disabled - Turnstile issue' };
        }
      }
      
      console.log('📍 Step 11: Clicking Continue...');
      await continueButton.click();
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      const currentUrl = page.url();
      console.log(`Current URL after signup: ${currentUrl}`);
      
      if (currentUrl.includes('/stylist/dashboard')) {
        console.log('✅ SUCCESS: Redirected to stylist dashboard!');
        return { success: true, url: currentUrl };
      } else if (currentUrl.includes('/sign-in') || currentUrl.includes('/signup')) {
        console.log('❌ FAILED: Redirected to sign-in page');
        return { success: false, issue: 'Redirected to sign-in instead of dashboard', url: currentUrl };
      } else {
        console.log(`⚠️ UNKNOWN: Redirected to ${currentUrl}`);
        return { success: false, issue: 'Unexpected redirect', url: currentUrl };
      }
    } else {
      console.log('❌ Continue button not found');
      return { success: false, issue: 'Continue button not found' };
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    return { success: false, issue: error.message };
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
    if (result.url) {
      console.log(`Final URL: ${result.url}`);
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
