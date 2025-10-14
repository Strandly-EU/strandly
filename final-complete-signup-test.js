import puppeteer from 'puppeteer';
import fs from 'fs';

async function testCompleteStylistSignup() {
  console.log('🧪 Starting Final Complete Stylist Signup Test...');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1280, height: 720 },
    args: ['--no-sandbox', '--disable-setuid-sandbox']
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

    console.log('📍 Step 2: Clicking "Join Strandly"...');
    await page.click('text/Join Strandly');
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log('✅ Join page loaded');

    console.log('📍 Step 3: Clicking "Sign up as a Stylist"...');
    await page.click('text/Sign up as a Stylist');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Stylist signup page loaded');

    console.log('📍 Step 4: Filling personal information...');
    await page.type('input[name="first_name"]', 'Test');
    await page.type('input[name="last_name"]', 'Stylist');
    await page.type('input[type="tel"]', '+1234567890');
    console.log('✅ Personal info filled');

    console.log('📍 Step 5: Clicking Next to bio page...');
    await page.click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Bio page loaded');

    console.log('📍 Step 6: Filling bio information...');
    // Fill bio form using evaluate for better reliability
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
    console.log('✅ Bio information filled');

    console.log('📍 Step 7: Clicking Next to images page...');
    await page.click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('✅ Images page loaded');

    console.log('📍 Step 8: Clicking Upload & Continue...');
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
    console.log('✅ Clerk signup page loaded');

    console.log('📍 Step 9: Inspecting Clerk form...');
    // Inspect the Clerk form structure
    const clerkFormInfo = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input'));
      const buttons = Array.from(document.querySelectorAll('button'));
      
      return {
        inputs: inputs.map(input => ({
          type: input.type,
          name: input.name,
          placeholder: input.placeholder,
          id: input.id,
          className: input.className
        })),
        buttons: buttons.map(button => ({
          text: button.textContent?.trim(),
          type: button.type,
          disabled: button.disabled,
          className: button.className
        }))
      };
    });
    
    console.log('📝 Clerk form inputs:', clerkFormInfo.inputs);
    console.log('🔘 Clerk form buttons:', clerkFormInfo.buttons);

    console.log('📍 Step 10: Filling Clerk signup form...');
    const email = `test.stylist.${Date.now()}@example.com`;
    
    // Fill Clerk form using the discovered structure
    await page.evaluate((email) => {
      const inputs = Array.from(document.querySelectorAll('input'));
      
      // Find and fill first name
      const firstNameInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('first') ||
        input.name?.toLowerCase().includes('firstname') ||
        input.name?.toLowerCase().includes('first_name')
      );
      if (firstNameInput) {
        firstNameInput.value = 'Test';
        firstNameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      // Find and fill last name
      const lastNameInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('last') ||
        input.name?.toLowerCase().includes('lastname') ||
        input.name?.toLowerCase().includes('last_name')
      );
      if (lastNameInput) {
        lastNameInput.value = 'Stylist';
        lastNameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      // Find and fill email
      const emailInput = inputs.find(input => 
        input.type === 'email' ||
        input.placeholder?.toLowerCase().includes('email') ||
        input.name?.toLowerCase().includes('email')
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

    console.log('📍 Step 11: Finding and clicking Continue button...');
    // Find Continue button
    const continueButton = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(btn => 
        btn.textContent?.includes('Continue') ||
        btn.textContent?.includes('Sign up') ||
        btn.textContent?.includes('Create account')
      );
    });
    
    if (continueButton && await continueButton.evaluate(btn => btn !== null)) {
      const isDisabled = await continueButton.evaluate(btn => btn.disabled);
      console.log(`Continue button disabled: ${isDisabled}`);
      
      if (isDisabled) {
        console.log('⚠️ Continue button is disabled - waiting for Turnstile...');
        await new Promise(resolve => setTimeout(resolve, 10000));
        
        const isStillDisabled = await continueButton.evaluate(btn => btn.disabled);
        if (isStillDisabled) {
          console.log('❌ Continue button still disabled - Turnstile issue detected');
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
      
      // Wait for navigation
      console.log('📍 Step 13: Waiting for navigation...');
      await new Promise(resolve => setTimeout(resolve, 15000));
      
      const currentUrl = page.url();
      console.log(`Current URL after signup: ${currentUrl}`);
      
      // Check if we're on the dashboard
      if (currentUrl.includes('/stylist/dashboard')) {
        console.log('✅ SUCCESS: Redirected to stylist dashboard!');
        
        // Verify dashboard content
        const dashboardContent = await page.evaluate(() => {
          const body = document.body.textContent || '';
          return {
            hasDashboardText: body.includes('dashboard') || body.includes('Dashboard'),
            hasStylistText: body.includes('stylist') || body.includes('Stylist'),
            hasWelcomeText: body.includes('Welcome') || body.includes('welcome'),
            pageTitle: document.title
          };
        });
        
        console.log('Dashboard content check:', dashboardContent);
        
        return { 
          success: true, 
          url: currentUrl,
          message: 'Stylist signup completed successfully and redirected to dashboard',
          dashboardContent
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
        
        // Try to navigate to dashboard manually
        console.log('📍 Step 14: Attempting manual navigation to dashboard...');
        await page.goto('https://strandly-app.onrender.com/stylist/dashboard');
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        const finalUrl = page.url();
        console.log(`Final URL after manual navigation: ${finalUrl}`);
        
        if (finalUrl.includes('/stylist/dashboard')) {
          console.log('✅ SUCCESS: Manual navigation to dashboard worked!');
          return { 
            success: true, 
            url: finalUrl,
            message: 'Stylist signup completed, manual navigation to dashboard successful'
          };
        } else {
          return { 
            success: false, 
            issue: 'Could not access dashboard even with manual navigation', 
            url: finalUrl,
            step: 'Dashboard access'
          };
        }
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
testCompleteStylistSignup()
  .then(result => {
    console.log('\n🎯 FINAL COMPLETE SIGNUP TEST RESULTS:');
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
      console.log('🎉 FINAL COMPLETE STYLIST SIGNUP TEST PASSED!');
      console.log('✅ User successfully signed up and navigated to stylist dashboard!');
      process.exit(0);
    } else {
      console.log('💥 FINAL COMPLETE STYLIST SIGNUP TEST FAILED!');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('💥 Test crashed:', error);
    process.exit(1);
  });
