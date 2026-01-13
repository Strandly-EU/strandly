import { createDirectus, rest, staticToken, createFlow, createOperation } from '@directus/sdk';

const DIRECTUS_URL = 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = 'TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b';

const client = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

async function createWelcomeFlow() {
  try {
    console.log('Creating Welcome Email Flow...');

    // 1. Create the Flow
    const flow = await client.request(createFlow({
      name: 'Welcome Email System (Scripted)',
      icon: 'mail',
      color: '#6B3F1D',
      status: 'active',
      trigger: 'action',
      accountability: 'all',
      options: {
        collections: ['user_profiles'],
        scope: ['items.create'],
      }
    }));

    console.log(`Flow created with ID: ${flow.id}`);

    // 2. Create "Determine if user is stylist or client" (Condition)
    const conditionOp = await client.request(createOperation({
      name: 'Determine if user is stylist or client',
      key: 'check_status',
      type: 'condition',
      position_x: 19,
      position_y: 1,
      flow: flow.id,
      options: {
        rule: {
          _and: [
            {
              "$trigger": {
                "payload": {
                  "status": {
                    "_eq": "published"
                  }
                }
              }
            }
          ]
        }
      }
    }));

    console.log('Condition operation created.');

    // 3. Create "Fetch client user details" (Read Data)
    const fetchDataOp = await client.request(createOperation({
      name: 'Fetch client user details',
      key: 'fetch_user',
      type: 'item_read',
      position_x: 37,
      position_y: 1,
      flow: flow.id,
      resolve: conditionOp.id, // Connect to success path of condition
      options: {
        collection: 'user_profiles',
        query: {
          filter: {
            clerk_user_id: {
              "_eq": "{{$trigger.payload.clerk_user_id}}"
            }
          },
          fields: [
            "id",
            "first_name",
            "last_name",
            "email",
            "status",
            "user_type"
          ]
        }
      }
    }));

    console.log('Fetch Data operation created.');

    // 4. Create "Send client welcome email" (Send Email)
    const emailBody = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to Strandly</title>
    <style>
        body { font-family: 'Open Sans', Arial, sans-serif; line-height: 1.6; color: #1a0f0a; background-color: #e7cfb1; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #6B3F1D 0%, #8B4513 100%); color: white; padding: 40px 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; font-weight: 600; }
        .content { padding: 40px 30px; }
        .welcome-text { font-size: 18px; margin-bottom: 30px; color: #1a0f0a; }
        .highlight { background: #e7cfb1; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #6B3F1D; }
        .cta-button { display: inline-block; background: #6B3F1D; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
        .features { margin: 30px 0; }
        .feature { margin: 15px 0; padding: 15px; background: #f8f9fa; border-radius: 8px; }
        .footer { background: #f8f9fa; padding: 30px; text-align: center; color: #666; font-size: 14px; }
        .social-links { margin: 20px 0; }
        .social-links a { color: #6B3F1D; text-decoration: none; margin: 0 10px; }
        .testimonial { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; font-style: italic; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Welcome to Strandly! 💫</h1>
            <p>Your journey to beautiful Afro hair starts here</p>
        </div>
        
        <div class="content">
            <div class="welcome-text">
                <p>Dear {{fetch_user.0.first_name}},</p>
                <p>Welcome to Strandly - Europe's premier platform for Afro hair styling! We're excited to help you discover talented stylists who understand and celebrate your unique hair journey.</p>
            </div>
            
            <div class="highlight">
                <h3>🎯 Get Started Today</h3>
                <p>Your client profile is ready! Here's how to find your perfect stylist:</p>
            </div>
            
            <div class="features">
                <div class="feature">
                    <strong>🔍 Browse Stylists</strong><br>
                    Explore our curated network of professional Afro hair stylists
                </div>
                <div class="feature">
                    <strong>📅 Book Instantly</strong><br>
                    Schedule appointments that fit your schedule
                </div>
                <div class="feature">
                    <strong>⭐ Read Reviews</strong><br>
                    See what other clients say about their experiences
                </div>
                <div class="feature">
                    <strong>💳 Secure Payments</strong><br>
                    Pay safely and easily through our platform
                </div>
            </div>
            
            <div style="text-align: center;">
                <a href="https://strandly.app/browse-stylists" class="cta-button">Find Your Stylist</a>
            </div>
            
            <div class="testimonial">
                <p>"Strandly connected me with the most amazing stylist who truly understood my hair needs. The booking process was seamless and the results were incredible!"</p>
                <p><strong>- Sarah M., London</strong></p>
            </div>
            
            <div class="highlight">
                <h3>🌟 Why Choose Strandly?</h3>
                <ul>
                    <li><strong>Expert Stylists:</strong> All stylists are verified professionals with Afro hair expertise</li>
                    <li><strong>Convenient Booking:</strong> Book appointments 24/7 from anywhere</li>
                    <li><strong>Transparent Pricing:</strong> See all costs upfront with no hidden fees</li>
                    <li><strong>Quality Guarantee:</strong> We stand behind every appointment</li>
                    <li><strong>Community:</strong> Join thousands of satisfied clients across Europe</li>
                </ul>
            </div>
            
            <div class="highlight">
                <h3>💡 Pro Tips for New Clients</h3>
                <ul>
                    <li>Complete your profile with your hair type and preferences</li>
                    <li>Upload photos of your current hair for better recommendations</li>
                    <li>Read stylist portfolios to find the perfect match</li>
                    <li>Book consultations for complex styling needs</li>
                </ul>
            </div>
            
            <p>Need help getting started? Our support team is here for you at <a href="mailto:support@strandly.app">support@strandly.app</a>.</p>
            
            <p>Welcome to the Strandly family - let's make your hair dreams come true!</p>
            
            <p>Best regards,<br>
            <strong>The Strandly Team</strong></p>
        </div>
        
        <div class="footer">
            <div class="social-links">
                <a href="https://instagram.com/strandly">Instagram</a> |
                <a href="https://facebook.com/strandly">Facebook</a> |
                <a href="https://twitter.com/strandly">Twitter</a>
            </div>
            <p>© 2024 Strandly. All rights reserved.</p>
            <p>You received this email because you created a client profile on Strandly.</p>
        </div>
    </div>
</body>
</html>`;

    const sendEmailOp = await client.request(createOperation({
      name: 'Send client welcome email',
      key: 'send_email',
      type: 'mail',
      position_x: 55,
      position_y: 1,
      flow: flow.id,
      resolve: fetchDataOp.id, // Connect to success path of fetch data
      options: {
        to: ["{{fetch_user.0.email}}"],
        subject: "Welcome to Strandly - Find Your Perfect Stylist! 💫",
        body: emailBody,
        type: "html"
      }
    }));

    console.log('Send Email operation created.');
    console.log('Flow setup complete!');

  } catch (error) {
    console.error('Error creating flow:', error);
  }
}

createWelcomeFlow();
