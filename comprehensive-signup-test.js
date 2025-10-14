import puppeteer from 'puppeteer';
import fs from 'fs';

async function testCompleteStylistSignupFlow() {
  console.log('🧪 Starting Comprehensive Stylist Signup Flow Test...');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1280, height: 720 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  let page;
  try {
    page = await browser.newPage();
    
    // Enable comprehensive console logging
    page.on('console', msg => {
      const text = msg.text();
      if (msg.type() === 'error' || 
          text.includes('Turnstile') || 
          text.includes('user_profiles') ||
          text.includes('StylistAuthContext') ||
          text.includes('Continue button') ||
          text.includes('signup') ||
          text.includes('dashboard') ||
          text.includes('redirect') ||
          text.includes('Clerk') ||
          text.includes('image') ||
          text.includes('upload')) {
        console.log(`[${msg.type().toUpperCase()}] ${text}`);
      }
    });

    // Track network requests
    page.on('request', request => {
      if (request.url().includes('user_profiles') || 
          request.url().includes('stylist_profiles') ||
          request.url().includes('clerk') ||
          request.url().includes('upload') ||
          request.url().includes('image')) {
        console.log(`🌐 REQUEST: ${request.method()} ${request.url()}`);
      }
    });

    page.on('response', response => {
      if (response.url().includes('user_profiles') || 
          response.url().includes('stylist_profiles') ||
          response.url().includes('clerk') ||
          response.url().includes('upload') ||
          response.url().includes('image')) {
        console.log(`🌐 RESPONSE: ${response.status()} ${response.url()}`);
      }
    });

    console.log('📍 Step 1: Navigating to homepage...');
    await page.goto('https://strandly-app.onrender.com/', { 
      waitUntil: 'networkidle2',
      timeout: 60000 
    });
    await page.screenshot({ path: 'test-screenshots/01-homepage.png' });
    console.log('✅ Homepage loaded');

    console.log('📍 Step 2: Clicking "Join Strandly"...');
    await page.click('text/Join Strandly');
    await new Promise(resolve => setTimeout(resolve, 2000));
    await page.screenshot({ path: 'test-screenshots/02-join-page.png' });
    console.log('✅ Join page loaded');

    console.log('📍 Step 3: Clicking "Sign up as a Stylist"...');
    await page.click('text/Sign up as a Stylist');
    await new Promise(resolve => setTimeout(resolve, 3000));
    await page.screenshot({ path: 'test-screenshots/03-stylist-signup.png' });
    console.log('✅ Stylist signup page loaded');

    console.log('📍 Step 4: Filling personal information...');
    await page.type('input[name="first_name"]', 'Test');
    await page.type('input[name="last_name"]', 'Stylist');
    await page.type('input[type="tel"]', '+1234567890');
    await page.screenshot({ path: 'test-screenshots/04-personal-info.png' });
    console.log('✅ Personal info filled');

    console.log('📍 Step 5: Clicking Next to bio page...');
    await page.click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 3000));
    await page.screenshot({ path: 'test-screenshots/05-bio-page.png' });
    console.log('✅ Bio page loaded');

    console.log('📍 Step 6: Filling bio information...');
    await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input[type="text"]'));
      const headlineInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('headline') ||
        input.name?.toLowerCase().includes('headline')
      );
      if (headlineInput) {
        headlineInput.value = 'Professional Afro Hair Stylist';
        headlineInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      const textareas = Array.from(document.querySelectorAll('textarea'));
      const bioTextarea = textareas.find(textarea => 
        textarea.placeholder?.toLowerCase().includes('bio') ||
        textarea.name?.toLowerCase().includes('bio')
      );
      if (bioTextarea) {
        bioTextarea.value = 'Professional Afro hair stylist with 5+ years of experience specializing in natural hair care, protective styles, and hair health education.';
        bioTextarea.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await page.screenshot({ path: 'test-screenshots/06-bio-filled.png' });
    console.log('✅ Bio information filled');

    console.log('📍 Step 7: Clicking Next to images page...');
    await page.click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 3000));
    await page.screenshot({ path: 'test-screenshots/07-images-page.png' });
    console.log('✅ Images page loaded');

    console.log('📍 Step 8: Testing image upload functionality...');
    // Check if there are file input fields
    const fileInputs = await page.$$('input[type="file"]');
    console.log(`Found ${fileInputs.length} file input fields`);
    
    if (fileInputs.length > 0) {
      console.log('📸 File upload fields found - testing upload...');
      // Create a test image file
      const testImagePath = 'test-screenshots/test-image.png';
      if (!fs.existsSync(testImagePath)) {
        // Create a simple test image using canvas
        await page.evaluate(() => {
          const canvas = document.createElement('canvas');
          canvas.width = 200;
          canvas.height = 200;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#6B3F1D';
          ctx.fillRect(0, 0, 200, 200);
          ctx.fillStyle = '#e7cfb1';
          ctx.font = '20px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('Test Image', 100, 100);
          
          canvas.toBlob((blob) => {
            const file = new File([blob], 'test-image.png', { type: 'image/png' });
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            
            const fileInput = document.querySelector('input[type="file"]');
            if (fileInput) {
              fileInput.files = dataTransfer.files;
              fileInput.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
        });
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        console.log('✅ Test image uploaded');
      }
    } else {
      console.log('⚠️ No file input fields found - skipping image upload test');
    }

    console.log('📍 Step 9: Clicking Upload & Continue...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const uploadButton = buttons.find(btn => 
        btn.textContent?.includes('Upload & Continue') ||
        btn.textContent?.includes('Continue')
      );
      if (uploadButton) {
        uploadButton.click();
      }
    });
    await new Promise(resolve => setTimeout(resolve, 5000));
    await page.screenshot({ path: 'test-screenshots/08-clerk-signup.png' });
    console.log('✅ Clerk signup page loaded');

    console.log('📍 Step 10: Filling Clerk signup form...');
    const email = `test.stylist.${Date.now()}@example.com`;
    
    await page.evaluate((email) => {
      const inputs = Array.from(document.querySelectorAll('input'));
      
      const firstNameInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('first') ||
        input.name?.toLowerCase().includes('firstname')
      );
      if (firstNameInput) {
        firstNameInput.value = 'Test';
        firstNameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      const lastNameInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('last') ||
        input.name?.toLowerCase().includes('lastname')
      );
      if (lastNameInput) {
        lastNameInput.value = 'Stylist';
        lastNameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      const emailInput = inputs.find(input => 
        input.type === 'email' ||
        input.placeholder?.toLowerCase().includes('email')
      );
      if (emailInput) {
        emailInput.value = email;
        emailInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      const passwordInput = inputs.find(input => 
        input.type === 'password' ||
        input.placeholder?.toLowerCase().includes('password')
      );
      if (passwordInput) {
        passwordInput.value = 'TestPassword123!';
        passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      const checkbox = inputs.find(input => input.type === 'checkbox');
      if (checkbox && !checkbox.checked) {
        checkbox.click();
      }
    }, email);
    
    await page.screenshot({ path: 'test-screenshots/09-clerk-form-filled.png' });
    console.log('✅ Clerk form filled');

    console.log('📍 Step 11: Checking Continue button status...');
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
        console.log('⚠️ Continue button is disabled - checking for Turnstile...');
        await new Promise(resolve => setTimeout(resolve, 10000));
        
        const isStillDisabled = await continueButton.evaluate(btn => btn ? btn.disabled : true);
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
      
      console.log('📍 Step 12: Clicking Continue...');
      await continueButton.click();
      console.log('✅ Continue button clicked');
      
      // Monitor the signup process
      console.log('📍 Step 13: Monitoring signup process...');
      let currentUrl = page.url();
      console.log(`Initial URL: ${currentUrl}`);
      
      for (let i = 0; i < 20; i++) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        currentUrl = page.url();
        console.log(`After ${(i + 1) * 2}s: ${currentUrl}`);
        
        // Check for error messages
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
      
      await page.screenshot({ path: 'test-screenshots/10-after-signup.png' });
      
      // Check final result
      if (currentUrl.includes('/stylist/dashboard')) {
        console.log('✅ SUCCESS: Redirected to stylist dashboard!');
        
        // Verify dashboard content
        const dashboardContent = await page.evaluate(() => {
          const body = document.body.textContent || '';
          return {
            hasDashboardText: body.includes('dashboard') || body.includes('Dashboard'),
            hasStylistText: body.includes('stylist') || body.includes('Stylist'),
            hasWelcomeText: body.includes('Welcome') || body.includes('welcome'),
            pageTitle: document.title,
            localStorage: {
              user_type: localStorage.getItem('user_type'),
              stylistOnboardingData: localStorage.getItem('stylistOnboardingData')
            }
          };
        });
        
        console.log('Dashboard content check:', dashboardContent);
        
        return { 
          success: true, 
          url: currentUrl,
          message: 'Complete stylist signup flow successful',
          dashboardContent
        };
      } else if (currentUrl.includes('/onboarding/stylist/signup')) {
        console.log('❌ FAILED: Still on signup page - redirect not working');
        return { 
          success: false, 
          issue: 'Still on signup page - redirect not working', 
          url: currentUrl
        };
      } else if (currentUrl.includes('/stylist/sign-in')) {
        console.log('⚠️ PARTIAL: Redirected to sign-in (possible auth loop)');
        return { 
          success: false, 
          issue: 'Redirected to sign-in instead of dashboard', 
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
testCompleteStylistSignupFlow()
  .then(result => {
    console.log('\n🎯 COMPREHENSIVE SIGNUP TEST RESULTS:');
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
    if (result.dashboardContent) {
      console.log(`Dashboard content:`, result.dashboardContent);
    }
    
    if (result.success) {
      console.log('🎉 COMPREHENSIVE SIGNUP TEST PASSED!');
      console.log('✅ Complete stylist signup flow working!');
      process.exit(0);
    } else {
      console.log('💥 COMPREHENSIVE SIGNUP TEST FAILED!');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('💥 Test crashed:', error);
    process.exit(1);
  });
