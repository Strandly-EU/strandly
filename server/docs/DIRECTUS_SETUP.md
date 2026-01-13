# Directus Setup Guide

For the webhook server to successfully create and update user profiles, your Directus instance must have the correct collections (data models) and permissions.

---

### 1. Required Collections & Fields

The server's code expects the following collections and key fields to exist. Please ensure your Directus project is set up accordingly.

#### `user_profiles`
This is the central collection for all users.

| Field Name | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID | Primary Key. |
| `clerk_user_id` | String | **CRITICAL**. Stores the user ID from Clerk (e.g., `user_...`). Must be unique. |
| `email` | String | User's email address. |
| `first_name` | String | User's first name. |
| `last_name` | String | User's last name. |
| `user_type` | String | `client` or `stylist`. Determines which relational profile is created. |
| `avatar` | File | Foreign key to `directus_files`. |
| `status` | String | `published`, `archived`, etc. |

#### `stylist_profiles`
Created when a user with `user_type: "stylist"` is created.

| Field Name | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID | Primary Key. |
| `user_id` | Many-to-One | **CRITICAL**. A relational link to the `user_profiles` collection. |
| `clerk_user_id` | String | Stores the user ID from Clerk for easy lookups. |
| `business_name` | String | The stylist's business name. |
| `status` | String | **CRITICAL**. The webhook sets this to `published` by default so stylists appear in search results. |

#### `client_profiles`
Created when a user with `user_type: "client"` is created.

| Field Name | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID | Primary Key. |
| `user_id` | Many-to-One | **CRITICAL**. A relational link to the `user_profiles` collection. |
| `clerk_user_id` | String | Stores the user ID from Clerk for easy lookups. |

---

### 2. Permissions for the API Token

The `VITE_DIRECTUS_TOKEN` you provide to the server must have sufficient permissions to perform its tasks.

1.  **Create a New Role** in Directus (`Settings` -> `Roles & Permissions`). Name it `Webhook Service`.

2.  **Configure Permissions** for this new role:
    - **`user_profiles`**: Grant **Create**, **Read**, and **Update** permissions.
    - **`stylist_profiles`**: Grant **Create**, **Read**, and **Update** permissions.
    - **`client_profiles`**: Grant **Create**, **Read**, and **Update** permissions.
    - **`directus_files`**: Grant **Create** and **Read** permissions. This is required for uploading user avatars.

3.  **Create a New User** (`Settings` -> `Roles & Permissions` -> `Users`).
    - Assign this user to the `Webhook Service` role.

4.  **Generate a Static Token** for this new user.
    - Find the `Token` field for the user and click to generate a static, non-expiring token.
    - **This token is your `VITE_DIRECTUS_TOKEN`**. Save it securely.
