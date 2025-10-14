// Test script to monitor when the Strandly app becomes available
import puppeteer from 'puppeteer';

async function testAppAvailability() {
  console.log('🚀 Starting app availability test...');
  
  const browser = await puppeteer.launch({ 
    headless: false,
    defaultViewport: null,
    args: ['--start-maximized']
  });
  
  const page = await browser.newPage();
  
  // Set up request interception to monitor all requests
  await page.setRequestInterception(true);
  
  page.on('request', (request) => {
    console.log(`📤 REQUEST: ${request.method()} ${request.url()}`);
    request.continue();
  });
  
  page.on('response', (response) => {
    const status = response.status();
    const url = response.url();
    const statusText = status >= 200 && status < 300 ? '✅' : status >= 400 ? '❌' : '⚠️';
    console.log(`${statusText} RESPONSE: ${status} ${url}`);
  });
  
  page.on('console', (msg) => {
    console.log(`🖥️  CONSOLE: ${msg.text()}`);
  });
  
  let attempts = 0;
  const maxAttempts = 20; // 20 attempts = 2 minutes
  
  while (attempts < maxAttempts) {
    attempts++;
    console.log(`\n🔄 Attempt ${attempts}/${maxAttempts} - Testing app availability...`);
    
    try {
      const response = await page.goto('https://strandly-app.onrender.com/', {
        waitUntil: 'networkidle0',
        timeout: 30000
      });
      
      const status = response.status();
      console.log(`📊 Response status: ${status}`);
      
      if (status === 200) {
        console.log('✅ SUCCESS! App is now available!');
        
        // Check if we can see the actual app content
        const title = await page.title();
        console.log(`📄 Page title: ${title}`);
        
        if (title.includes('Strandly') && !title.includes('Application loading')) {
          console.log('🎉 App is fully loaded and ready!');
          
          // Take a screenshot
          await page.screenshot({ 
            path: 'app-loaded-successfully.png',
            fullPage: true 
          });
          console.log('📸 Screenshot saved as app-loaded-successfully.png');
          
          // Test navigation
          console.log('🧭 Testing navigation...');
          try {
            await page.click('button:has-text("Join Strandly")');
            await page.waitForTimeout(2000);
            console.log('✅ Navigation test successful!');
          } catch (navError) {
            console.log('⚠️ Navigation test failed:', navError.message);
          }
          
          break;
        } else {
          console.log('⏳ App is responding but still loading...');
        }
      } else {
        console.log(`❌ App not ready yet (status: ${status})`);
      }
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
    }
    
    if (attempts < maxAttempts) {
      console.log('⏳ Waiting 6 seconds before next attempt...');
      await new Promise(resolve => setTimeout(resolve, 6000));
    }
  }
  
  if (attempts >= maxAttempts) {
    console.log('❌ App did not become available within the timeout period');
  }
  
  console.log('\n🏁 Test completed');
  await browser.close();
}

testAppAvailability().catch(console.error);
