import puppeteer from 'puppeteer';
import fs from 'fs';

async function testCompleteFlow() {
  console.log('🧪 Testing Complete Stylist Signup Flow...');
  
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
          text.includes('redirect') ||
          text.includes('dashboard') ||
          text.includes('signup') ||
          text.includes('StylistDashboard') ||
          text.includes('StylistAuthContext') ||
          text.includes('Clerk')) {
        console.log(`[${msg.type().toUpperCase()}] ${text}`);
      }
    });

    console.log('📍 Step 1: Starting complete flow...');
    await page.goto('https://strandly-app.onrender.com/', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    console.log('✅ Homepage loaded');

    console.log('📍 Step 2: Navigating to stylist signup...');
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
      
      // Wait for navigation and track the flow
      console.log('📍 Step 5: Waiting for navigation...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      let currentUrl = page.url();
      console.log(`URL after 5s: ${currentUrl}`);
      
      // Wait a bit more and check again
      await new Promise(resolve => setTimeout(resolve, 5000));
      currentUrl = page.url();
      console.log(`URL after 10s: ${currentUrl}`);
      
      // Wait a bit more and check final result
      await new Promise(resolve => setTimeout(resolve, 5000));
      currentUrl = page.url();
      console.log(`Final URL after 15s: ${currentUrl}`);
      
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
testCompleteFlow()
  .then(result => {
    console.log('\n🎯 COMPLETE FLOW TEST RESULTS:');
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
    if (result.dashboardContent) {
      console.log(`Dashboard content:`, result.dashboardContent);
    }
    
    if (result.success) {
      console.log('🎉 COMPLETE FLOW TEST PASSED!');
      console.log('✅ Stylist signup flow working end-to-end!');
      process.exit(0);
    } else {
      console.log('💥 COMPLETE FLOW TEST FAILED!');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('💥 Test crashed:', error);
    process.exit(1);
  });
