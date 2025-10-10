const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: false, devtools: true });
  const page = await browser.newPage();
  
  // Listen for console messages
  page.on('console', msg => {
    console.log('CONSOLE:', msg.type(), msg.text());
  });
  
  // Listen for page errors
  page.on('pageerror', error => {
    console.log('PAGE ERROR:', error.message);
  });
  
  // Listen for network errors
  page.on('requestfailed', request => {
    console.log('REQUEST FAILED:', request.url(), request.failure().errorText);
  });
  
  console.log('Navigating to http://localhost:8083...');
  await page.goto('http://localhost:8083', { waitUntil: 'networkidle0' });
  
  console.log('Page loaded, waiting for Clerk components...');
  await page.waitForTimeout(3000);
  
  // Check if Clerk components are present
  const clerkElements = await page.$$('[data-clerk]');
  console.log('Clerk elements found:', clerkElements.length);
  
  // Check for any error messages
  const errorElements = await page.$$('[data-error], .error, .clerk-error');
  console.log('Error elements found:', errorElements.length);
  
  // Check for Clerk-specific elements
  const signInElements = await page.$$('[data-clerk-sign-in], .clerk-sign-in');
  console.log('Sign-in elements found:', signInElements.length);
  
  // Check the page content
  const pageContent = await page.content();
  console.log('Page contains "clerk":', pageContent.includes('clerk'));
  console.log('Page contains "SignIn":', pageContent.includes('SignIn'));
  
  // Take a screenshot
  await page.screenshot({ path: 'debug-clerk.png', fullPage: true });
  console.log('Screenshot saved as debug-clerk.png');
  
  await browser.close();
})().catch(console.error);
