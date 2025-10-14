import puppeteer from 'puppeteer';
import fs from 'fs';

async function testRedirectFix() {
  console.log('🧪 Testing Redirect Fix...');
  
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
      const text = msg.text();
      if (msg.type() === 'error' || 
          text.includes('redirect') ||
          text.includes('dashboard') ||
          text.includes('signup') ||
          text.includes('Clerk')) {
        console.log(`[${msg.type().toUpperCase()}] ${text}`);
      }
    });

    console.log('📍 Step 1: Navigating to homepage...');
    await page.goto('https://strandly-app.onrender.com/', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    console.log('✅ Homepage loaded');

    console.log('📍 Step 2: Quick navigation to stylist signup...');
    await page.goto('https://strandly-app.onrender.com/onboarding/stylist/signup');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Stylist signup page loaded');

    console.log('📍 Step 3: Filling Clerk signup form...');
    const email = `test.stylist.${Date.now()}@example.com`;
    
    // Fill Clerk form
    await page.evaluate((email) => {
      const inputs = Array.from(document.querySelectorAll('input'));
      
      // Find and fill first name
      const firstNameInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('first') ||
        input.name?.toLowerCase().includes('firstname')
      );
      if (firstNameInput) {
        firstNameInput.value = 'Test';
        firstNameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      // Find and fill last name
      const lastNameInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('last') ||
        input.name?.toLowerCase().includes('lastname')
      );
      if (lastNameInput) {
        lastNameInput.value = 'Stylist';
        lastNameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      // Find and fill email
      const emailInput = inputs.find(input => 
        input.type === 'email' ||
        input.placeholder?.toLowerCase().includes('email')
      );
      if (emailInput) {
        emailInput.value = email;
        emailInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      // Find and fill password
      const passwordInput = inputs.find(input => 
        input.type === 'password' ||
        input.placeholder?.toLowerCase().includes('password')
      );
      if (passwordInput) {
        passwordInput.value = 'TestPassword123!';
        passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      // Find and check terms checkbox
      const checkbox = inputs.find(input => input.type === 'checkbox');
      if (checkbox && !checkbox.checked) {
        checkbox.click();
      }
    }, email);
    
    console.log('✅ Clerk form filled');

    console.log('📍 Step 4: Clicking Continue...');
    const continueButton = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(btn => 
        btn.textContent?.includes('Continue') ||
        btn.textContent?.includes('Sign up')
      );
    });
    
    if (continueButton && await continueButton.evaluate(btn => btn !== null)) {
      await continueButton.click();
      console.log('✅ Continue button clicked');
      
      // Wait for navigation
      console.log('📍 Step 5: Waiting for navigation...');
      await new Promise(resolve => setTimeout(resolve, 10000));
      
      const currentUrl = page.url();
      console.log(`Current URL after signup: ${currentUrl}`);
      
      if (currentUrl.includes('/stylist/dashboard')) {
        console.log('✅ SUCCESS: Redirected to stylist dashboard!');
        return { 
          success: true, 
          url: currentUrl,
          message: 'Redirect fix working - user redirected to dashboard'
        };
      } else if (currentUrl.includes('/onboarding/stylist/signup')) {
        console.log('❌ FAILED: Still redirecting to signup page');
        return { 
          success: false, 
          issue: 'Still redirecting to signup page instead of dashboard', 
          url: currentUrl
        };
      } else {
        console.log(`⚠️ UNKNOWN: Redirected to ${currentUrl}`);
        return { 
          success: false, 
          issue: 'Unexpected redirect', 
          url: currentUrl
        };
      }
    } else {
      console.log('❌ Continue button not found');
      return { 
        success: false, 
        issue: 'Continue button not found'
      };
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    return { 
      success: false, 
      issue: error.message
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
testRedirectFix()
  .then(result => {
    console.log('\n🎯 REDIRECT FIX TEST RESULTS:');
    console.log(`Success: ${result.success}`);
    if (result.issue) {
      console.log(`Issue: ${result.issue}`);
    }
    if (result.url) {
      console.log(`Final URL: ${result.url}`);
    }
    if (result.message) {
      console.log(`Message: ${result.message}`);
    }
    
    if (result.success) {
      console.log('🎉 REDIRECT FIX TEST PASSED!');
      console.log('✅ User successfully redirected to stylist dashboard!');
      process.exit(0);
    } else {
      console.log('💥 REDIRECT FIX TEST FAILED!');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('💥 Test crashed:', error);
    process.exit(1);
  });
