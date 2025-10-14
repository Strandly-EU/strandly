import puppeteer from 'puppeteer';
import fs from 'fs';

async function debugSignupProcess() {
  console.log('🔍 Debugging Signup Process...');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1280, height: 720 },
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  let page;
  try {
    page = await browser.newPage();
    
    // Enable ALL console logging
    page.on('console', msg => {
      console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
    });

    // Track ALL network requests
    page.on('request', request => {
      console.log(`🌐 REQUEST: ${request.method()} ${request.url()}`);
    });

    page.on('response', response => {
      if (response.status() >= 400) {
        console.log(`🌐 ERROR RESPONSE: ${response.status()} ${response.url()}`);
      }
    });

    console.log('📍 Step 1: Navigating to signup page...');
    await page.goto('https://strandly-app.onrender.com/onboarding/stylist/signup', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    console.log('✅ Signup page loaded');

    console.log('📍 Step 2: Filling Clerk signup form...');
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
        console.log('✅ First name filled');
      }
      
      // Find and fill last name
      const lastNameInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('last') ||
        input.name?.toLowerCase().includes('lastname')
      );
      if (lastNameInput) {
        lastNameInput.value = 'Stylist';
        lastNameInput.dispatchEvent(new Event('input', { bubbles: true }));
        console.log('✅ Last name filled');
      }
      
      // Find and fill email
      const emailInput = inputs.find(input => 
        input.type === 'email' ||
        input.placeholder?.toLowerCase().includes('email')
      );
      if (emailInput) {
        emailInput.value = email;
        emailInput.dispatchEvent(new Event('input', { bubbles: true }));
        console.log('✅ Email filled');
      }
      
      // Find and fill password
      const passwordInput = inputs.find(input => 
        input.type === 'password' ||
        input.placeholder?.toLowerCase().includes('password')
      );
      if (passwordInput) {
        passwordInput.value = 'TestPassword123!';
        passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
        console.log('✅ Password filled');
      }
      
      // Find and check terms checkbox
      const checkbox = inputs.find(input => input.type === 'checkbox');
      if (checkbox && !checkbox.checked) {
        checkbox.click();
        console.log('✅ Terms checkbox checked');
      }
    }, email);
    
    console.log('✅ Clerk form filled');

    console.log('📍 Step 3: Clicking Continue...');
    const continueButton = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(btn => 
        btn.textContent?.includes('Continue') ||
        btn.textContent?.includes('Sign up')
      );
    });
    
    if (continueButton && await continueButton.evaluate(btn => btn !== null)) {
      const isDisabled = await continueButton.evaluate(btn => btn ? btn.disabled : true);
      console.log(`Continue button disabled: ${isDisabled}`);
      
      if (isDisabled) {
        console.log('⚠️ Continue button is disabled - waiting...');
        await new Promise(resolve => setTimeout(resolve, 10000));
        
        const isStillDisabled = await continueButton.evaluate(btn => btn ? btn.disabled : true);
        if (isStillDisabled) {
          console.log('❌ Continue button still disabled');
          return { 
            success: false, 
            issue: 'Continue button disabled - Turnstile issue'
          };
        }
      }
      
      await continueButton.click();
      console.log('✅ Continue button clicked');
      
      // Monitor the process step by step
      console.log('📍 Step 4: Monitoring signup process...');
      
      for (let i = 0; i < 30; i++) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        const currentUrl = page.url();
        console.log(`After ${i + 1}s: ${currentUrl}`);
        
        // Check for any error messages on the page
        const errorMessages = await page.evaluate(() => {
          const errorElements = document.querySelectorAll('[class*="error"], [class*="Error"], .cl-formFieldErrorText');
          return Array.from(errorElements).map(el => el.textContent?.trim()).filter(text => text);
        });
        
        if (errorMessages.length > 0) {
          console.log('❌ Error messages found:', errorMessages);
        }
        
        // Check if we've been redirected
        if (currentUrl !== 'https://strandly-app.onrender.com/onboarding/stylist/signup') {
          console.log(`🎯 REDIRECTED to: ${currentUrl}`);
          break;
        }
      }
      
      const finalUrl = page.url();
      console.log(`Final URL: ${finalUrl}`);
      
      if (finalUrl.includes('/stylist/dashboard')) {
        console.log('✅ SUCCESS: Redirected to stylist dashboard!');
        return { 
          success: true, 
          url: finalUrl,
          message: 'Signup successful and redirected to dashboard'
        };
      } else {
        console.log(`❌ FAILED: Unexpected final URL: ${finalUrl}`);
        return { 
          success: false, 
          issue: 'Unexpected final URL', 
          url: finalUrl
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
debugSignupProcess()
  .then(result => {
    console.log('\n🎯 DEBUG RESULTS:');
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
    
    process.exit(result.success ? 0 : 1);
  })
  .catch(error => {
    console.error('💥 Test crashed:', error);
    process.exit(1);
  });
