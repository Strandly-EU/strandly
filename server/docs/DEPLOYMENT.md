# Deployment Guide

This server is ready to be deployed using Docker. The included `Dockerfile` creates an optimized, multi-stage build for production.

---

### 1. Deploying to Sliplane (or similar services)

1.  **Create a New Git Repository**:
    - Move this `server` directory to a new, separate location on your machine.
    - Initialize a new Git repository within it:
      ```bash
      git init
      git add .
      git commit -m "Initial commit for webhook server"
      ```
    - Create a new repository on GitHub (or another provider) and push your code to it.

2.  **Create a New Service on Sliplane**:
    - In your Sliplane dashboard, choose to create a new service from your Git repository.
    - Connect the new repository you just created.
    - Sliplane should automatically detect the `Dockerfile`. If it asks how to deploy, choose the Dockerfile option.

3.  **Configure Environment Variables**:
    - In your Sliplane service settings, find the section for **Environment Variables**.
    - Add the secrets required for the server to run. Refer to the main `README.md` for the full list (`CLERK_WEBHOOK_SECRET`, `VITE_DIRECTUS_URL`, `VITE_DIRECTUS_TOKEN`).

4.  **Deploy**:
    - Trigger the deployment. Sliplane will pull your code, build the Docker image, and start the server.
    - Check the logs to ensure the server started successfully.

---

### 2. Setting Up a Custom Domain

To use a professional URL like `webhook.strandlyeu.com`, you need to configure a custom domain.

1.  **In Your Sliplane Project Dashboard**:
    - Find the "Domains" or "Networking" section for your deployed webhook server.
    - Choose to "Add a custom domain".
    - Enter `webhook.strandlyeu.com` as the domain name.

2.  **Get Your DNS Record from Sliplane**:
    - Sliplane will provide a DNS record you need to add at your domain registrar. It will look something like this:
      - **Type**: `CNAME`
      - **Name/Host**: `webhook`
      - **Value/Target**: `some-random-sliplane-url.sliplane.app`

3.  **In Your Domain Provider's DNS Settings**:
    - Go to the website where you manage the DNS for `strandlyeu.com` (e.g., GoDaddy, Namecheap, Cloudflare).
    - Find the DNS management page.
    - Create a **new `CNAME` record** using the exact values Sliplane gave you.

4.  **Verification & SSL**:
    - After you add the DNS record, it can take a few minutes to a few hours for the change to be recognized globally.
    - Sliplane will automatically detect the change, verify your domain, and provision a free SSL certificate.
    - Your server will then be accessible at `https://webhook.strandlyeu.com`.

---

### 3. Final Step: Update Clerk Webhook URL

- Go back to your **Clerk Dashboard** -> **Webhooks**.
- Update the endpoint URL to your new production URL:
  `https://webhook.strandlyeu.com/api/webhooks/clerk`
- **IMPORTANT**: Ensure you are using your **Production** Clerk instance and keys for your deployed application.
