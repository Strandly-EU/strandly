# System Architecture

This document explains how the three main components of the user synchronization system—Clerk, the Webhook Server, and Directus—interact with each other.

### Data Flow Diagram

```
+-----------------+      +----------------------+      +------------------+
|                 |      |                      |      |                  |
|   Clerk         |----->|  Webhook Server      |----->|  Directus API    |
| (User Auth)     |      |  (This Service)      |      |  (Database)      |
|                 |      |                      |      |                  |
+-----------------+      +----------------------+      +------------------+
       |                                                       ^
       | 1. User signs up / updates profile                    | 4. Profile is created
       |    in the main application.                           |    or updated.
       |
       | 2. Clerk sends a signed
       |    webhook event (e.g., user.created)
       |    to the Webhook Server's public URL.
       |
       v
+----------------------+
|                      |
|  Webhook Server      |
|                      |
| 3. Server verifies   |
|    the signature     |
|    from Clerk and    |
|    sends the user    |
|    data to Directus. |
+----------------------+
```

### Component Responsibilities

1.  **Clerk**
    - The primary source of truth for user authentication.
    - Manages user sign-up, sign-in, and profile updates.
    - When a user is created, updated, or deleted, Clerk sends a secure webhook event to a pre-configured URL.

2.  **Webhook Server (This Service)**
    - Its only job is to listen for incoming webhook events from Clerk.
    - It uses a **signing secret** to verify that each request is genuinely from Clerk and has not been tampered with.
    - It transforms the data from the Clerk event into the format expected by the Directus API.
    - It uses a **static API token** to authenticate with Directus and create, update, or delete user profiles.

3.  **Directus**
    - Acts as the main database and content management system for the Strandly application.
    - Stores all user profile data, stylist information, client data, etc.
    - It receives data from the Webhook Server and has no direct connection to Clerk.

### Why this Architecture?

- **Decoupling**: The frontend application, authentication system (Clerk), and database (Directus) are all decoupled. They don't need to know about each other's internal details.
- **Security**: The webhook server acts as a secure bridge. It ensures that only verified requests from Clerk can modify the user database. The frontend application never directly communicates with the webhook server.
- **Reliability**: If the main application is down, user sign-ups via Clerk can still be processed and synced to Directus as soon as the webhook server receives the event.
