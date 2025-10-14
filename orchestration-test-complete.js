import puppeteer from 'puppeteer';
import fs from 'fs';

async function runCompleteOrchestrationTest() {
  console.log('🎭 Starting Complete Orchestration Test...');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1280, height: 720 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  let page;
  const testResults = {
    steps: [],
    errors: [],
    successes: [],
    finalStatus: 'unknown'
  };

  try {
    page = await browser.newPage();
    
    // Enhanced console logging
    page.on('console', msg => {
      const text = msg.text();
      const timestamp = new Date().toISOString();
      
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
          text.includes('upload') ||
          text.includes('retry') ||
          text.includes('API call attempt')) {
        console.log(`[${timestamp}] [${msg.type().toUpperCase()}] ${text}`);
        testResults.steps.push({
          timestamp,
          type: msg.type(),
          message: text
        });
      }
    });

    // Track network requests
    page.on('request', request => {
      if (request.url().includes('user_profiles') || 
          request.url().includes('stylist_profiles') ||
          request.url().includes('clerk') ||
          request.url().includes('upload') ||
          request.url().includes('image') ||
          request.url().includes('files')) {
        console.log(`🌐 REQUEST: ${request.method()} ${request.url()}`);
      }
    });

    page.on('response', response => {
      if (response.url().includes('user_profiles') || 
          response.url().includes('stylist_profiles') ||
          response.url().includes('clerk') ||
          response.url().includes('upload') ||
          response.url().includes('image') ||
          response.url().includes('files')) {
        const status = response.status();
        const statusEmoji = status >= 400 ? '❌' : '✅';
        console.log(`${statusEmoji} RESPONSE: ${status} ${response.url()}`);
        
        if (status >= 400) {
          testResults.errors.push({
            url: response.url(),
            status,
            timestamp: new Date().toISOString()
          });
        } else {
          testResults.successes.push({
            url: response.url(),
            status,
            timestamp: new Date().toISOString()
          });
        }
      }
    });

    // Test Step 1: Homepage
    console.log('📍 Step 1: Testing homepage load...');
    await page.goto('https://strandly-app.onrender.com/', { 
      waitUntil: 'networkidle2',
      timeout: 60000 
    });
    await page.screenshot({ path: 'orchestration-screenshots/01-homepage.png' });
    testResults.steps.push({ step: 1, status: 'success', message: 'Homepage loaded' });

    // Test Step 2: Navigation to signup
    console.log('📍 Step 2: Testing navigation to signup...');
    await page.click('text/Join Strandly');
    await new Promise(resolve => setTimeout(resolve, 3000));
    await page.screenshot({ path: 'orchestration-screenshots/02-join-page.png' });
    testResults.steps.push({ step: 2, status: 'success', message: 'Join page loaded' });

    // Test Step 3: Stylist signup selection
    console.log('📍 Step 3: Testing stylist signup selection...');
    await page.click('text/Sign up as a Stylist');
    await new Promise(resolve => setTimeout(resolve, 3000));
    await page.screenshot({ path: 'orchestration-screenshots/03-stylist-signup.png' });
    testResults.steps.push({ step: 3, status: 'success', message: 'Stylist signup page loaded' });

    // Test Step 4: Personal information form
    console.log('📍 Step 4: Testing personal information form...');
    await page.type('input[name="first_name"]', 'Orchestration');
    await page.type('input[name="last_name"]', 'Test');
    await page.type('input[type="tel"]', '+1234567890');
    await page.screenshot({ path: 'orchestration-screenshots/04-personal-info.png' });
    testResults.steps.push({ step: 4, status: 'success', message: 'Personal info filled' });

    // Test Step 5: Bio form
    console.log('📍 Step 5: Testing bio form...');
    await page.click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 3000));
    await page.screenshot({ path: 'orchestration-screenshots/05-bio-page.png' });
    
    await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input[type="text"]'));
      const headlineInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('headline') ||
        input.name?.toLowerCase().includes('headline')
      );
      if (headlineInput) {
        headlineInput.value = 'Professional Afro Hair Stylist - Orchestration Test';
        headlineInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      const textareas = Array.from(document.querySelectorAll('textarea'));
      const bioTextarea = textareas.find(textarea => 
        textarea.placeholder?.toLowerCase().includes('bio') ||
        textarea.name?.toLowerCase().includes('bio')
      );
      if (bioTextarea) {
        bioTextarea.value = 'Professional Afro hair stylist with 5+ years of experience specializing in natural hair care, protective styles, and hair health education. This is an orchestration test to verify complete signup flow functionality.';
        bioTextarea.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await page.screenshot({ path: 'orchestration-screenshots/06-bio-filled.png' });
    testResults.steps.push({ step: 5, status: 'success', message: 'Bio form filled' });

    // Test Step 6: Images page with upload
    console.log('📍 Step 6: Testing images page and upload functionality...');
    await page.click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 3000));
    await page.screenshot({ path: 'orchestration-screenshots/07-images-page.png' });
    
    // Test image upload with retry mechanism
    const fileInputs = await page.$$('input[type="file"]');
    console.log(`Found ${fileInputs.length} file input fields`);
    
    if (fileInputs.length > 0) {
      console.log('📸 Testing image upload with retry mechanism...');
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
        ctx.fillText('Orchestration Test', 100, 100);
        
        canvas.toBlob((blob) => {
          const file = new File([blob], 'orchestration-test-image.png', { type: 'image/png' });
          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(file);
          
          const fileInput = document.querySelector('input[type="file"]');
          if (fileInput) {
            fileInput.files = dataTransfer.files;
            fileInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
      });
      
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait for upload with retry
      console.log('✅ Image upload test completed');
    }
    
    await page.screenshot({ path: 'orchestration-screenshots/08-images-uploaded.png' });
    testResults.steps.push({ step: 6, status: 'success', message: 'Images page and upload tested' });

    // Test Step 7: Clerk signup
    console.log('📍 Step 7: Testing Clerk signup with enhanced configuration...');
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
    await page.screenshot({ path: 'orchestration-screenshots/09-clerk-signup.png' });
    testResults.steps.push({ step: 7, status: 'success', message: 'Clerk signup page loaded' });

    // Test Step 8: Clerk form with enhanced configuration
    console.log('📍 Step 8: Testing Clerk form with enhanced configuration...');
    const email = `orchestration.test.${Date.now()}@example.com`;
    
    await page.evaluate((email) => {
      const inputs = Array.from(document.querySelectorAll('input'));
      
      const firstNameInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('first') ||
        input.name?.toLowerCase().includes('firstname')
      );
      if (firstNameInput) {
        firstNameInput.value = 'Orchestration';
        firstNameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      const lastNameInput = inputs.find(input => 
        input.placeholder?.toLowerCase().includes('last') ||
        input.name?.toLowerCase().includes('lastname')
      );
      if (lastNameInput) {
        lastNameInput.value = 'Test';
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
        passwordInput.value = 'OrchestrationTest123!';
        passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      const checkbox = inputs.find(input => input.type === 'checkbox');
      if (checkbox && !checkbox.checked) {
        checkbox.click();
      }
    }, email);
    
    await page.screenshot({ path: 'orchestration-screenshots/10-clerk-form-filled.png' });
    testResults.steps.push({ step: 8, status: 'success', message: 'Clerk form filled with enhanced config' });

    // Test Step 9: Continue button and signup completion
    console.log('📍 Step 9: Testing Continue button and signup completion...');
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
      
      if (!isDisabled) {
        console.log('📍 Clicking Continue with enhanced configuration...');
        await continueButton.click();
        console.log('✅ Continue button clicked');
        
        // Monitor the enhanced signup process
        console.log('📍 Monitoring enhanced signup process...');
        let currentUrl = page.url();
        console.log(`Initial URL: ${currentUrl}`);
        
        for (let i = 0; i < 30; i++) {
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
            testResults.errors.push({
              step: 9,
              message: `Error messages: ${errorMessages.join(', ')}`,
              timestamp: new Date().toISOString()
            });
          }
          
          // Check if we've been redirected
          if (currentUrl !== 'https://strandly-app.onrender.com/onboarding/stylist/signup') {
            console.log(`🎯 REDIRECTED to: ${currentUrl}`);
            break;
          }
        }
        
        await page.screenshot({ path: 'orchestration-screenshots/11-after-signup.png' });
        
        // Check final result
        if (currentUrl.includes('/stylist/dashboard')) {
          console.log('✅ SUCCESS: Redirected to stylist dashboard!');
          testResults.finalStatus = 'success';
          testResults.steps.push({ step: 9, status: 'success', message: 'Successfully redirected to dashboard' });
          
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
          
          console.log('Dashboard content verification:', dashboardContent);
          testResults.dashboardContent = dashboardContent;
          
        } else if (currentUrl.includes('/onboarding/stylist/signup')) {
          console.log('❌ FAILED: Still on signup page - enhanced configuration not working');
          testResults.finalStatus = 'failed';
          testResults.steps.push({ step: 9, status: 'failed', message: 'Still on signup page after enhanced configuration' });
        } else if (currentUrl.includes('/stylist/sign-in')) {
          console.log('⚠️ PARTIAL: Redirected to sign-in (possible auth loop)');
          testResults.finalStatus = 'partial';
          testResults.steps.push({ step: 9, status: 'partial', message: 'Redirected to sign-in instead of dashboard' });
        } else {
          console.log(`⚠️ UNKNOWN: Redirected to ${currentUrl}`);
          testResults.finalStatus = 'unknown';
          testResults.steps.push({ step: 9, status: 'unknown', message: `Unexpected redirect to ${currentUrl}` });
        }
      } else {
        console.log('❌ Continue button still disabled after enhanced configuration');
        testResults.finalStatus = 'failed';
        testResults.steps.push({ step: 9, status: 'failed', message: 'Continue button still disabled' });
      }
    } else {
      console.log('❌ Continue button not found');
      testResults.finalStatus = 'failed';
      testResults.steps.push({ step: 9, status: 'failed', message: 'Continue button not found' });
    }

  } catch (error) {
    console.error('❌ Orchestration test failed with error:', error.message);
    testResults.finalStatus = 'error';
    testResults.steps.push({ 
      step: 'error', 
      status: 'error', 
      message: error.message,
      timestamp: new Date().toISOString()
    });
  } finally {
    try {
      await browser.close();
    } catch (closeError) {
      console.error('Failed to close browser:', closeError);
    }
  }

  return testResults;
}

// Create screenshots directory
if (!fs.existsSync('orchestration-screenshots')) {
  fs.mkdirSync('orchestration-screenshots');
}

// Run the orchestration test
runCompleteOrchestrationTest()
  .then(results => {
    console.log('\n🎭 ORCHESTRATION TEST RESULTS:');
    console.log(`Final Status: ${results.finalStatus}`);
    console.log(`Total Steps: ${results.steps.length}`);
    console.log(`Successes: ${results.successes.length}`);
    console.log(`Errors: ${results.errors.length}`);
    
    console.log('\n📊 Step-by-Step Results:');
    results.steps.forEach((step, index) => {
      const statusEmoji = step.status === 'success' ? '✅' : 
                         step.status === 'failed' ? '❌' : 
                         step.status === 'partial' ? '⚠️' : '❓';
      console.log(`${statusEmoji} Step ${step.step || index + 1}: ${step.message}`);
    });
    
    if (results.errors.length > 0) {
      console.log('\n❌ Errors Found:');
      results.errors.forEach((error, index) => {
        console.log(`${index + 1}. ${error.url || 'Unknown'}: ${error.status || 'Unknown'} - ${error.message || 'No message'}`);
      });
    }
    
    if (results.dashboardContent) {
      console.log('\n🏠 Dashboard Content Verification:');
      console.log(JSON.stringify(results.dashboardContent, null, 2));
    }
    
    // Save detailed results
    fs.writeFileSync('orchestration-test-results.json', JSON.stringify(results, null, 2));
    console.log('\n💾 Detailed results saved to orchestration-test-results.json');
    
    if (results.finalStatus === 'success') {
      console.log('🎉 ORCHESTRATION TEST PASSED!');
      console.log('✅ Complete stylist signup flow working with all fixes!');
      process.exit(0);
    } else {
      console.log('💥 ORCHESTRATION TEST FAILED!');
      console.log('❌ Issues remain that prevent complete signup flow');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('💥 Orchestration test crashed:', error);
    process.exit(1);
  });
