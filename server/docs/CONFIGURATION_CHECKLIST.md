# Full Setup & Configuration Checklist

For the webhook system to function correctly, three separate services—Clerk, Directus, and this deployed server—must be configured to work together. Follow this checklist carefully.

---

### 1. Clerk Configuration

Your Clerk application needs to know where to send webhook events.

- [ ] **Set Webhook Endpoint URL**:
  - In your [Clerk Dashboard](https://dashboard.clerk.com/), navigate to the **Webhooks** section.
  - Create or select an endpoint.
  - Set the URL to your server's production URL: `https://webhook.strandlyeu.com/api/webhooks/clerk`.

- [ ] **Subscribe to User Events**:
  - In the same webhook configuration, ensure you have subscribed to the following events:
    - `user.created`
    - `user.updated`
    - `user.deleted`

- [ ] **Obtain the Webhook Signing Secret**:
  - This secret is used to verify that requests are genuinely from Clerk.
  - Find the **Signing Secret** in your Clerk webhook settings.
  - Copy this value. You will need it for the `CLERK_WEBHOOK_SECRET` environment variable on your server.

---

### 2. Directus Configuration

Your Directus instance must have the correct data structure and permissions for the server to write data.

- [ ] **Verify Data Models (Collections)**:
  - The webhook server is hard-coded to work with specific collections and fields.
  - Ensure the following collections exist in your Directus project:
    - `user_profiles`
    - `stylist_profiles`
    - `client_profiles`
  - For a detailed schema reference, see the `DIRECTUS_SETUP.md` guide.

- [ ] **Create a Dedicated API User Role**:
  - In Directus, create a new Role named `Webhook Service` (or similar).
  - Configure the permissions for this role to have **Create**, **Read**, and **Update** access on the `user_profiles`, `stylist_profiles`, and `client_profiles` collections.

- [ ] **Generate a Static API Token**:
  - Create a new User in Directus and assign it the `Webhook Service` role.
  - For that user, generate a **Static Token**. This token does not expire.
  - Copy this token. You will need it for the `VITE_DIRECTUS_TOKEN` environment variable on your server.

---

### 3. Deployment Platform Configuration (Sliplane)

Your hosting environment needs the secrets to connect to Clerk and Directus.

- [ ] **Set Environment Variables**:
  - In your Sliplane service dashboard, navigate to the **Environment Variables** section.
  - Add the following secrets:
    - `CLERK_WEBHOOK_SECRET`: The signing secret you copied from the Clerk dashboard.
    - `VITE_DIRECTUS_URL`: The URL to your Directus API (`https://api.strandlyeu.com`).
    - `VITE_DIRECTUS_TOKEN`: The static API token you generated from your `Webhook Service` user in Directus.
