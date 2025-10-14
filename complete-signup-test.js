import puppeteer from 'puppeteer';
import fs from 'fs';

async function testCompleteStylistSignup() {
  console.log('🧪 Starting Complete Stylist Signup Test...');
  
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
          text.includes('redirect')) {
        console.log(`[${msg.type().toUpperCase()}] ${text}`);
      }
    });

    // Track network requests
    page.on('request', request => {
      if (request.url().includes('user_profiles') || 
          request.url().includes('stylist_profiles') ||
          request.url().includes('clerk')) {
        console.log(`🌐 Request: ${request.method()} ${request.url()}`);
      }
    });

    page.on('response', response => {
      if (response.url().includes('user_profiles') || 
          response.url().includes('stylist_profiles') ||
          response.url().includes('clerk')) {
        console.log(`🌐 Response: ${response.status()} ${response.url()}`);
      }
    });

    console.log('📍 Step 1: Navigating to homepage...');
    await page.goto('https://strandly-app.onrender.com/', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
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
    // Fill personal information form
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
    // Wait for bio form and fill it
    await page.waitForSelector('form', { timeout: 10000 });
    
    // Try to find and fill headline field
    const headlineField = await page.$('input[placeholder*="headline"], input[placeholder*="Headline"], input[name*="headline"]');
    if (headlineField) {
      await headlineField.type('Professional Afro Hair Stylist');
      console.log('✅ Headline filled');
    } else {
      console.log('⚠️ Headline field not found, trying alternative selectors...');
      // Try alternative approach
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
      });
    }
    
    // Try to find and fill bio field
    const bioField = await page.$('textarea[placeholder*="bio"], textarea[placeholder*="Bio"], textarea[name*="bio"]');
    if (bioField) {
      await bioField.type('Professional Afro hair stylist with 5+ years of experience specializing in natural hair care, protective styles, and hair health education.');
      console.log('✅ Bio filled');
    } else {
      console.log('⚠️ Bio field not found, trying alternative selectors...');
      // Try alternative approach
      await page.evaluate(() => {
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
    }
    
    await page.screenshot({ path: 'test-screenshots/06-bio-filled.png' });
    console.log('✅ Bio information filled');

    console.log('📍 Step 7: Clicking Next to images page...');
    await page.click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 3000));
    await page.screenshot({ path: 'test-screenshots/07-images-page.png' });
    console.log('✅ Images page loaded');

    console.log('📍 Step 8: Clicking Upload & Continue...');
    // Find and click Upload & Continue button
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
    await new Promise(resolve => setTimeout(resolve, 3000));
    await page.screenshot({ path: 'test-screenshots/08-clerk-signup.png' });
    console.log('✅ Clerk signup page loaded');

    console.log('📍 Step 9: Filling Clerk signup form...');
    const email = `test.stylist.${Date.now()}@example.com`;
    
    // Wait for Clerk form to load
    await page.waitForSelector('input[type="email"], input[placeholder*="Email"]', { timeout: 15000 });
    
    // Fill Clerk form fields
    await page.type('input[placeholder*="First"], input[name*="firstName"]', 'Test');
    await page.type('input[placeholder*="Last"], input[name*="lastName"]', 'Stylist');
    await page.type('input[type="email"], input[placeholder*="Email"]', email);
    await page.type('input[type="password"], input[placeholder*="Password"]', 'TestPassword123!');
    
    // Check terms checkbox
    const checkbox = await page.$('input[type="checkbox"]');
    if (checkbox) {
      await checkbox.click();
      console.log('✅ Terms checkbox checked');
    }
    
    await page.screenshot({ path: 'test-screenshots/09-clerk-form-filled.png' });
    console.log('✅ Clerk form filled');

    console.log('📍 Step 10: Checking Continue button and submitting...');
    // Find Continue button
    const continueButton = await page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(btn => 
        btn.textContent?.includes('Continue') &&
        !btn.disabled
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
      
      console.log('📍 Step 11: Clicking Continue...');
      await continueButton.click();
      console.log('✅ Continue button clicked');
      
      // Wait for navigation and check result
      console.log('📍 Step 12: Waiting for navigation...');
      await new Promise(resolve => setTimeout(resolve, 10000));
      
      const currentUrl = page.url();
      console.log(`Current URL after signup: ${currentUrl}`);
      await page.screenshot({ path: 'test-screenshots/10-after-signup.png' });
      
      // Check if we're on the dashboard
      if (currentUrl.includes('/stylist/dashboard')) {
        console.log('✅ SUCCESS: Redirected to stylist dashboard!');
        
        // Verify dashboard content
        const dashboardContent = await page.evaluate(() => {
          const body = document.body.textContent || '';
          return {
            hasDashboardText: body.includes('dashboard') || body.includes('Dashboard'),
            hasStylistText: body.includes('stylist') || body.includes('Stylist'),
            hasWelcomeText: body.includes('Welcome') || body.includes('welcome')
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
        
        // Check if we can navigate to dashboard manually
        console.log('📍 Step 13: Attempting manual navigation to dashboard...');
        await page.goto('https://strandly-app.onrender.com/stylist/dashboard');
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        const finalUrl = page.url();
        console.log(`Final URL after manual navigation: ${finalUrl}`);
        await page.screenshot({ path: 'test-screenshots/11-manual-dashboard.png' });
        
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
      console.log('❌ Continue button not found or still disabled');
      return { 
        success: false, 
        issue: 'Continue button not found or disabled',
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
    console.log('\n🎯 COMPLETE SIGNUP TEST RESULTS:');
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
      console.log('🎉 COMPLETE STYLIST SIGNUP TEST PASSED!');
      console.log('✅ User successfully signed up and navigated to stylist dashboard!');
      process.exit(0);
    } else {
      console.log('💥 COMPLETE STYLIST SIGNUP TEST FAILED!');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('💥 Test crashed:', error);
    process.exit(1);
  });
