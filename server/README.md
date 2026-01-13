# Strandly Clerk Webhook Server

This is a standalone Express.js server designed to handle webhook events from Clerk. It is responsible for synchronizing user data (creations, updates, deletions) from your Clerk authentication service to your Directus database.

This server is intended to be deployed as a separate, long-running service on a platform like Sliplane, Render, Fly.io, or Railway.

---

## 📚 Project Documentation

For a complete understanding of this server, please refer to the documents in the `/docs` directory:

- **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)**: Understand how Clerk, this server, and Directus work together.
- **[CONFIGURATION_CHECKLIST.md](./docs/CONFIGURATION_CHECKLIST.md)**: A step-by-step checklist for configuring Clerk, Directus, and your deployment environment.
- **[DEPLOYMENT.md](./docs/DEPLOYMENT.md)**: A detailed guide for deploying this server to a hosting service like Sliplane and setting up a custom domain.
- **[DIRECTUS_SETUP.md](./docs/DIRECTUS_SETUP.md)**: Details on the required Directus collections and permissions.

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- [Node.js](https://nodejs.org/en/) (v20 or later recommended)
- [npm](https://www.npmjs.com/)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in this directory (you can copy `.env.example`) and fill in the following values:

| Variable | Description | Required |
| :--- | :--- | :--- |
| `CLERK_WEBHOOK_SECRET` | The webhook signing secret from your Clerk Dashboard. | ✅ Yes |
| `VITE_DIRECTUS_URL` | The full URL of your Directus API. | ✅ Yes |
| `VITE_DIRECTUS_TOKEN` | A Directus static admin token with required permissions. | ✅ Yes |
| `PORT` | The port for the server to listen on (defaults to 3001). | ❌ No |

### 4. Start the Development Server
This command uses `tsx` to run the TypeScript server with auto-reloading.
```bash
npm run dev
```
The server will be running at `http://localhost:3001`.

### 5. Test Locally with `ngrok`
To receive webhooks from Clerk on your local machine, expose your server to the internet:
```bash
# In a new terminal, start ngrok
ngrok http 3001
```
Use the public URL provided by `ngrok` in your Clerk webhook settings.

---

## 📜 Available Scripts

- `npm run dev`: Starts the server in development mode with hot-reloading.
- `npm run build`: Compiles the TypeScript code to JavaScript in the `dist` directory.
- `npm start`: Starts the server from the compiled JavaScript code (for production).
- `npm run typecheck`: Checks the project for TypeScript errors without compiling.
# webhook-server
# webhook-server
