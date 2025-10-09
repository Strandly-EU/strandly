# Strandly Stylist Dashboard: Full Documentation

## 1. Overview

The Strandly Stylist Dashboard is a comprehensive, secure, and user-friendly interface that empowers stylists to manage their entire business presence on the platform. It is designed to provide full control over their public profile, services, bookings, and client interactions, while aligning with Strandly's existing design system and technical architecture (React, Directus, Shadcn UI).

The dashboard is built on a phased rollout plan, ensuring that core functionalities are delivered quickly and reliably, with more advanced features introduced over time.

---

## 2. Core Purpose & Value Proposition

-   **Independence & Trust (v1.0):** Give stylists full control over their profile, services, and bookings to build trust and autonomy.
-   **Efficiency & Professionalism (v1.1):** Introduce advanced booking logic, interactivity, and client relationship tools to streamline their workflow.
-   **Growth & Revenue (v2.0 - Pro):** Launch a monetized tier with analytics, AI-powered insights, and salon management features to help stylists grow their business.

---

## 3. Phased Rollout Plan

The dashboard's development is structured into three main phases:

| Phase | Release Focus                                                    | Core Value                  |
| :---- | :--------------------------------------------------------------- | :-------------------------- |
| **v1.0 – Ready** | Give stylists full control over their profile, services, and bookings. | **Independence & Trust**    |
| **v1.1 – Coming Soon** | Introduce advanced booking logic and client relationship tools.    | **Efficiency & Professionalism** |
| **v2.0 – Pro**     | Launch monetized tier: analytics, AI insights, salon management. | **Growth & Revenue**        |

---

## 4. Technical Implementation

-   **Backend (Directus):**
    -   Leverages existing collections: `stylist_profiles`, `user_profiles`, `services`, `bookings`, and `reviews`.
    -   **Role-Based Access Control (RBAC):**
        -   `stylist` role: Can only access and manage their own data, filtered by `user_id`.
        -   `admin` role: Has full access to manage all stylists and platform data.
        -   `client` role: Has no access to the dashboard.
-   **Frontend (React + Vite + Shadcn UI):**
    -   All dashboard pages and components are located under the `/dashboard/stylist/*` route.
    -   The UI is built using Strandly's reusable components (`Card`, `Button`, `Table`, etc.) and adheres to the design rules defined in `.cursor/rules/strandly.mdc`.
-   **State Management:**
    -   **React Query:** Used for all server-side data fetching, caching, and state management (e.g., fetching bookings, clients, and earnings).
    -   **React Context:** Used for global client-side state, such as the authenticated user's information.

---

## 5. Feature Breakdown by Version

### v1.0 – Ready Features

#### **Profile Management**
-   **Functionality:** Full CRUD control over their public-facing profile.
-   **Fields:**
    -   `business_name`, `stylist_name`, `bio`
    -   `profile_image`, `cover_image` (upload and change)
    -   `business_address`, `business_phone`, `business_email`
    -   Social media links
-   **Components:**
    -   `ProfileForm.tsx`: A form for editing all profile fields.
    -   `ImageUploader.tsx`: A component for uploading images to Directus.
    -   `PublicProfilePreview.tsx`: A button that links to `/stylists/:id`.

#### **Service Management**
-   **Functionality:** Full CRUD control over the services they offer.
-   **Fields:**
    -   `name`, `description`, `price`, `duration`
    -   `is_active` (toggle for visibility)
-   **Components:**
    -   `ServiceList.tsx`: A table or list view of all services.
    -   `ServiceForm.tsx`: A modal form for creating and editing services.

#### **Booking & Availability Management**
-   **Functionality:** Manage their schedule and appointments.
-   **Fields:**
    -   `availability` (weekly schedule)
    -   `booking_status` (e.g., `pending`, `confirmed`, `cancelled`)
-   **Components:**
    *   `AvailabilityForm.tsx`: A form to set weekly working hours.
    *   `BookingList.tsx`: A list view of upcoming and past bookings.
    *   `BookingActions.tsx`: Buttons to `Accept`, `Decline`, or `Cancel` a booking.

#### **Reviews & Account Settings**
-   **Functionality:** Basic account management and feedback monitoring.
-   **Components:**
    *   `ReviewList.tsx`: A read-only list of all client reviews.
    *   `AccountSettingsForm.tsx`: A form to update email and password.

### v1.1 – Coming Soon Features

-   **Dashboard Overview:** Snapshot cards and a recent activity feed.
-   **Advanced Bookings Management:** Interactive calendar view, rescheduling, and "Mark as Completed/No Show".
-   **Client Management:** A directory of clients with their booking history and personal notes.
-   **Advanced Availability:** A way to set one-off unavailable dates (e.g., for vacations).

### v2.0 – Pro (Monetized) Features

-   **Earnings & Analytics:** Dashboards for revenue, transaction history, and performance metrics.
-   **Advanced Client & Service Analytics:** Insights into top clients and most profitable services.
-   **AI-Powered Suggestions:** Recommendations for service pricing and promotions.
-   **Team & Salon Management:** A feature for salon owners to manage multiple stylists under one account.
-   **Calendar Sync:** Two-way synchronization with Google Calendar.

---
