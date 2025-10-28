# Strandly Feedback Flow Documentation

## 🎯 Overview

The **Strandly Feedback Notification System** is a robust Directus flow that automatically sends professional email notifications when users submit feedback through the Strandly platform.

## 🔧 Flow Configuration

### Flow Details
- **Flow ID**: `4f1a1168-1964-4cb0-a133-99f438fd9258`
- **Name**: Strandly Feedback Notification System
- **Status**: Active
- **Trigger**: Event-based (items.create)
- **Collection**: feedback
- **Icon**: feedback
- **Color**: #6B3F1D (Strandly Brown)

### Operations Structure

#### 1. Main Conditional Operation
- **ID**: `2f76564e-f99d-4036-b44b-804c75a4a2b2`
- **Type**: Condition
- **Purpose**: Routes high-priority feedback to email notification, others to logging only
- **Condition**: `priority._eq = "high"`

#### 2. Email Notification Operation
- **ID**: `01650e99-1e9b-4e1d-a5ee-d7407982e5d9`
- **Type**: Notification
- **Target Email**: `hello@strandlyeu.com`
- **Subject**: `🎯 Strandly Feedback: {{subject}}`

#### 3. Logging Operation
- **ID**: `7dcb54c9-c2fb-4164-b6d9-8272fa99a994`
- **Type**: Log
- **Level**: Info
- **Purpose**: Logs all feedback submissions for monitoring

## 📧 Email Template Features

### Professional Design
- **Responsive HTML**: Mobile-friendly design
- **Strandly Branding**: Uses official colors (#6B3F1D, #8B4513, #e7cfb1)
- **Custom Styling**: Professional typography and layout
- **Visual Elements**: Gradient headers, styled buttons, priority badges

### Dynamic Content
- **Feedback Type**: Displays type (bug, feature_request, feedback, general)
- **Priority Level**: Color-coded priority badges (high=red, medium=orange, low=green)
- **User Information**: Email and user type when available
- **Timestamps**: Automatic creation time
- **Action Buttons**: Direct links to admin panel and app

### Template Variables
```handlebars
{{type}} - Feedback type
{{subject}} - Feedback subject
{{description}} - Detailed description
{{user_email}} - Submitter email (optional)
{{user_type}} - User type (client/stylist)
{{priority}} - Priority level
{{created_at}} - Submission timestamp
```

## 🚀 How It Works

### 1. User Submits Feedback
- User fills out feedback form in Strandly app
- Feedback data is saved to `feedback` collection
- Flow is automatically triggered

### 2. Flow Processing
- **High Priority**: Sends email notification + logs
- **Medium/Low Priority**: Logs only (reduces email spam)

### 3. Email Delivery
- Professional HTML email sent to `hello@strandlyeu.com`
- Includes all feedback details with proper formatting
- Action buttons for quick admin access

## 📋 Feedback Collection Schema

```json
{
  "id": "number",
  "type": "bug|feature_request|feedback|general",
  "subject": "string",
  "description": "string",
  "user_email": "string (optional)",
  "user_id": "string (optional)",
  "user_type": "stylist|client (optional)",
  "screenshot": "string (optional)",
  "priority": "low|medium|high",
  "status": "open|in_progress|resolved|closed",
  "created_at": "datetime",
  "updated_at": "datetime"
}
```

## 🛠️ Maintenance & Monitoring

### Flow Status Check
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  "https://api.strandlyeu.com/flows/4f1a1168-1964-4cb0-a133-99f438fd9258"
```

### Test Feedback Submission
```bash
curl -X POST -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "bug",
    "subject": "Test Feedback",
    "description": "Testing the feedback flow",
    "user_email": "test@example.com",
    "priority": "high"
  }' \
  "https://api.strandlyeu.com/items/feedback"
```

### View Recent Feedback
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  "https://api.strandlyeu.com/items/feedback?sort=-created_at&limit=10"
```

## 🔧 Customization Options

### Email Recipients
To change the target email, update the operation:
```bash
curl -X PATCH -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"options": {"to": ["new-email@example.com"]}}' \
  "https://api.strandlyeu.com/operations/01650e99-1e9b-4e1d-a5ee-d7407982e5d9"
```

### Priority Threshold
To change which priorities trigger emails, update the condition:
```bash
curl -X PATCH -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"options": {"conditions": {"priority": {"_in": ["high", "medium"]}}}}' \
  "https://api.strandlyeu.com/operations/2f76564e-f99d-4036-b44b-804c75a4a2b2"
```

### Email Template
To modify the email template, update the operation body:
```bash
curl -X PATCH -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"options": {"body": "NEW_HTML_TEMPLATE"}}' \
  "https://api.strandlyeu.com/operations/01650e99-1e9b-4e1d-a5ee-d7407982e5d9"
```

## 🚨 Troubleshooting

### Common Issues

1. **Emails Not Sending**
   - Check Directus email configuration
   - Verify SMTP settings
   - Check flow status (should be "active")

2. **Template Variables Not Rendering**
   - Ensure field names match collection schema
   - Check for typos in variable names
   - Verify data is being saved correctly

3. **Flow Not Triggering**
   - Confirm flow is active
   - Check trigger configuration
   - Verify collection name matches

### Debug Steps

1. **Check Flow Status**
   ```bash
   curl -H "Authorization: Bearer YOUR_TOKEN" \
     "https://api.strandlyeu.com/flows/4f1a1168-1964-4cb0-a133-99f438fd9258"
   ```

2. **Test Manual Trigger**
   - Create test feedback entry
   - Check if flow executes
   - Monitor logs for errors

3. **Verify Email Configuration**
   - Check Directus email settings
   - Test with simple notification
   - Verify SMTP credentials

## 📊 Performance & Limits

- **Trigger**: Event-based (immediate)
- **Processing Time**: < 1 second
- **Email Delivery**: Depends on SMTP configuration
- **Rate Limits**: None (handled by Directus)
- **Storage**: Minimal (logs only)

## 🔐 Security Considerations

- **Authentication**: Requires valid Directus token
- **Data Privacy**: User emails are optional
- **Access Control**: Admin-only flow management
- **Email Security**: Uses configured SMTP settings

## 📈 Future Enhancements

### Planned Features
- [ ] Slack notifications for high-priority feedback
- [ ] Auto-response emails to users
- [ ] Feedback categorization and routing
- [ ] Integration with ticketing system
- [ ] Analytics and reporting dashboard

### Potential Improvements
- [ ] Multi-language email templates
- [ ] Rich text support in descriptions
- [ ] File attachment handling
- [ ] Feedback status updates via email
- [ ] User feedback history tracking

---

**Last Updated**: October 28, 2025  
**Flow Version**: 1.0  
**Maintainer**: Strandly Development Team  
**Support**: hello@strandlyeu.com
