# Welcome Email Flow Documentation

## Overview

The Strandly Welcome Email System automatically sends customized welcome emails to users upon account creation. The system uses Directus Flows to trigger emails when a new user profile is created in the `user_profiles` collection.

## Flow Configuration

### Flow Details
- **Flow ID**: `944dd224-1ee0-49f4-848d-e83dca58da8c`
- **Name**: Welcome Email System
- **Status**: Active
- **Trigger**: Event-based (items.create on `user_profiles` collection)
- **Accountability**: All

### URL
View and manage the flow at: https://strandly.onrender.com/admin/settings/flows/944dd224-1ee0-49f4-848d-e83dca58da8c

## How It Works

### 1. Trigger Event
When a new user profile is created in the `user_profiles` collection, the flow automatically triggers.

### 2. User Type Detection
The first operation determines whether the user is a stylist or client by checking the `user_type` field in the payload:
- If `user_type === "stylist"` → Goes to stylist flow
- If `user_type === "client"` → Goes to client flow

### 3. Fetch User Details
The system fetches user details from the `user_profiles` collection including:
- First name
- Last name
- Email
- Status
- User type

### 4. Send Welcome Email
Based on the user type, a customized welcome email is sent:

#### For Stylists
- **Subject**: "Welcome to Strandly - Your Stylist Journey Begins! 🎉"
- **Recipient**: Stylist's email address
- **Content**: Professional welcome message with:
  - Personalized greeting
  - Next steps guide
  - Feature highlights
  - Profile completion CTA
  - Support contact information

#### For Clients
- **Subject**: "Welcome to Strandly - Find Your Perfect Stylist! 💫"
- **Recipient**: Client's email address
- **Content**: Welcoming message with:
  - Personalized greeting
  - How to get started
  - Feature overview
  - Testimonial
  - Pro tips for new clients
  - Support contact information

### 5. Error Handling
If email sending fails, the error is logged with details for debugging.

## Flow Operations

### Operation 1: Determine User Type
- **Type**: Condition
- **Key**: `determine_user_type`
- **Filter**: Checks if `user_type` equals "stylist"
- **Success Path**: Stylist welcome flow
- **Failure Path**: Client welcome flow

### Operation 2: Fetch Stylist User Details
- **Type**: Item Read
- **Key**: `fetch_stylist_user`
- **Collection**: `user_profiles`
- **Filters**: `clerk_user_id` equals trigger key
- **Fields**: id, first_name, last_name, email, status, user_type

### Operation 3: Fetch Client User Details
- **Type**: Item Read
- **Key**: `fetch_client_user`
- **Collection**: `user_profiles`
- **Filters**: `clerk_user_id` equals trigger key
- **Fields**: id, first_name, last_name, email, status, user_type

### Operation 4: Send Stylist Welcome Email
- **Type**: Mail
- **Key**: `send_stylist_welcome_email`
- **To**: `{{fetch_stylist_user.data.email}}`
- **Subject**: "Welcome to Strandly - Your Stylist Journey Begins! 🎉"
- **Body**: HTML email template (see below)

### Operation 5: Send Client Welcome Email
- **Type**: Mail
- **Key**: `send_client_welcome_email`
- **To**: `{{fetch_client_user.data.email}}`
- **Subject**: "Welcome to Strandly - Find Your Perfect Stylist! 💫"
- **Body**: HTML email template (see below)

### Operation 6 & 7: Error Logging
- **Type**: Log
- **Keys**: `handle_email_error`, `handle_client_email_error`
- **Purpose**: Log any errors during email sending

## Email Templates

### Stylist Welcome Email Features

**Visual Design:**
- Brand colors (#6B3F1D, #8B4513 for header gradient)
- Warm beige background (#e7cfb1)
- Clean, professional layout
- Responsive HTML structure

**Content Sections:**
1. Header with Strandly branding
2. Personalized welcome message
3. "What's Next?" section with profile completion steps
4. Feature list with benefits for stylists
5. Call-to-action button to complete profile
6. "Why Choose Strandly?" section
7. Support contact information
8. Footer with social links

**Key Information Included:**
- How to complete portfolio
- Setting availability
- Defining pricing
- Downloading the app
- Benefits of the platform
- Community features

### Client Welcome Email Features

**Visual Design:**
- Same brand colors and styling
- Testimonial section for social proof
- Client-focused messaging

**Content Sections:**
1. Header with Strandly branding
2. Personalized welcome message
3. "Get Started Today" section
4. Feature list tailored to clients
5. Call-to-action button to find stylists
6. Client testimonial
7. "Why Choose Strandly?" section
8. Pro tips for new clients
9. Support contact information
10. Footer with social links

**Key Information Included:**
- How to browse stylists
- Booking process
- Reading reviews
- Secure payments
- Expert verification
- Platform benefits
- Tips for new users

## Data Flow

```
User creates account via Clerk
  ↓
User profile created in user_profiles collection
  ↓
Flow triggers automatically
  ↓
Check user_type field
  ↓
├─ If "stylist" → Fetch stylist details → Send stylist welcome email
└─ If "client" → Fetch client details → Send client welcome email
  ↓
Email sent via Directus Mail integration
```

## Testing the Flow

### Manual Testing

1. **Create a Test Stylist Account:**
   - Sign up through the app with email containing "stylist"
   - Complete onboarding flow
   - Check email inbox for welcome email

2. **Create a Test Client Account:**
   - Sign up through the app with regular email
   - Complete client onboarding
   - Check email inbox for welcome email

### Verification Checklist

- [ ] Welcome email received within 5 minutes of account creation
- [ ] Email displays correctly in various email clients
- [ ] All links in email are working
- [ ] Personalization (name) is correct
- [ ] Email content matches user type (stylist vs client)
- [ ] Brand colors and styling are consistent
- [ ] Images/logo load correctly

## Troubleshooting

### Email Not Received

**Possible Causes:**
1. Email was sent to spam folder
2. Email service not configured in Directus
3. User's email address has typo
4. Flow execution failed

**Solutions:**
1. Check spam/junk folder
2. Verify Directus email configuration
3. Check user profile for correct email
4. Review flow execution logs in Directus

### Incorrect Email Sent

**Possible Causes:**
1. User type not set correctly
2. Flow condition logic issue
3. Data fetching error

**Solutions:**
1. Verify `user_type` field in user_profiles
2. Check flow condition filter
3. Review operation logs for data fetching

### HTML Rendering Issues

**Possible Causes:**
1. Email client doesn't support certain HTML
2. CSS not properly inlined
3. Template syntax errors

**Solutions:**
1. Use inline styles only
2. Test in multiple email clients
3. Check template for syntax errors

## Maintenance

### Regular Tasks
- Monitor flow execution logs weekly
- Review email delivery rates monthly
- Update email content quarterly
- Test flow functionality after Directus updates

### Content Updates
Email templates can be updated by modifying the "Send Welcome Email" operations in the Directus Flow interface.

### Adding New Features
To add new features to welcome emails:
1. Access the flow at the URL above
2. Edit the relevant "Send Welcome Email" operation
3. Update the HTML body template
4. Test the changes
5. Save and activate

## Support

For issues or questions about the welcome email system:
- Review Directus flow execution logs
- Check email service configuration
- Contact development team
- Check Directus documentation

## Email Service Configuration

The flow uses Directus's built-in Mail operation which requires email service configuration in Directus settings. Verify that:
- SMTP server is configured
- Email credentials are correct
- From address is set
- Email service is not blocked by firewall

## Security Considerations

- User email addresses are stored securely in Directus
- Email sending is rate-limited by Directus
- Personal data is only used for intended purpose
- GDPR compliance for email communications

## Performance

- Flow execution time: Typically < 2 seconds
- Email delivery time: Depends on email service (usually < 1 minute)
- No impact on user registration speed (async processing)




