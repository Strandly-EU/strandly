import puppeteer from 'puppeteer';

async function inspectSignupPage() {
  console.log('🔍 Inspecting Stylist Signup Page...');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1280, height: 720 },
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    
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

    console.log('📍 Step 2: Clicking "Join Strandly"...');
    await page.click('text/Join Strandly');
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('📍 Step 3: Clicking "Sign up as a Stylist"...');
    await page.click('text/Sign up as a Stylist');
    await new Promise(resolve => setTimeout(resolve, 3000));

    console.log('📍 Step 4: Inspecting form elements...');
    
    // Get all input fields
    const inputs = await page.$$eval('input', inputs => 
      inputs.map(input => ({
        type: input.type,
        name: input.name,
        placeholder: input.placeholder,
        id: input.id,
        className: input.className
      }))
    );
    
    console.log('📝 Found input fields:');
    inputs.forEach((input, index) => {
      console.log(`  ${index + 1}. Type: ${input.type}, Name: ${input.name}, Placeholder: ${input.placeholder}`);
    });

    // Get all buttons
    const buttons = await page.$$eval('button', buttons => 
      buttons.map(button => ({
        text: button.textContent?.trim(),
        type: button.type,
        disabled: button.disabled,
        className: button.className
      }))
    );
    
    console.log('🔘 Found buttons:');
    buttons.forEach((button, index) => {
      console.log(`  ${index + 1}. Text: "${button.text}", Type: ${button.type}, Disabled: ${button.disabled}`);
    });

    // Get all textareas
    const textareas = await page.$$eval('textarea', textareas => 
      textareas.map(textarea => ({
        name: textarea.name,
        placeholder: textarea.placeholder,
        id: textarea.id,
        className: textarea.className
      }))
    );
    
    console.log('📄 Found textareas:');
    textareas.forEach((textarea, index) => {
      console.log(`  ${index + 1}. Name: ${textarea.name}, Placeholder: ${textarea.placeholder}`);
    });

    // Take a screenshot
    await page.screenshot({ path: 'test-screenshots/inspect-form.png' });
    console.log('📸 Screenshot saved as inspect-form.png');

    // Try to fill the form based on what we found
    console.log('📍 Step 5: Attempting to fill form...');
    
    // Try different selectors for first name
    const firstNameSelectors = [
      'input[name="first_name"]',
      'input[placeholder*="First"]',
      'input[placeholder*="first"]',
      'input[placeholder*="Name"]',
      'input[type="text"]'
    ];
    
    let filled = false;
    for (const selector of firstNameSelectors) {
      try {
        const element = await page.$(selector);
        if (element) {
          await element.type('Test');
          console.log(`✅ Filled first name using selector: ${selector}`);
          filled = true;
          break;
        }
      } catch (e) {
        console.log(`❌ Failed with selector: ${selector}`);
      }
    }
    
    if (!filled) {
      console.log('❌ Could not fill first name field');
    }

    // Wait a bit and take another screenshot
    await new Promise(resolve => setTimeout(resolve, 2000));
    await page.screenshot({ path: 'test-screenshots/after-fill.png' });

    console.log('✅ Inspection complete!');

  } catch (error) {
    console.error('❌ Inspection failed:', error);
  } finally {
    await browser.close();
  }
}

// Create screenshots directory
import fs from 'fs';
if (!fs.existsSync('test-screenshots')) {
  fs.mkdirSync('test-screenshots');
}

inspectSignupPage();
