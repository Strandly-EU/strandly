import { createClerkClient } from "@clerk/backend";
import dotenv from "dotenv";
import fetch from "node-fetch"; // Fallback for older node if needed, but we have it in package.json

dotenv.config();

const CLERK_SECRET_KEY =
  process.env.CLERK_SECRET_KEY ||
  "sk_live_LzdXyKpatBLXJjIm5lYMGNjKAnDNq8uZ0MTLTMX6bO";
const DIRECTUS_URL =
  process.env.VITE_DIRECTUS_URL || "https://api.strandlyeu.com";
const DIRECTUS_TOKEN =
  process.env.VITE_DIRECTUS_TOKEN || "SaZtatGbxnRsbcY5iSoXc9m8OEttQZjE";

const clerkClient = createClerkClient({ secretKey: CLERK_SECRET_KEY });

async function directusRequest(endpoint, options = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${DIRECTUS_TOKEN}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Directus API Error: ${response.status} ${text}`);
  }

  return response.json();
}

async function syncClerkToDirectus() {
  console.log("🚀 Starting Clerk-Directus Synchronization Audit...");

  try {
    // 1. Fetch all users from Clerk
    console.log("📥 Fetching users from Clerk...");
    const clerkUsers = await clerkClient.users.getUserList({
      limit: 500, // Adjust as needed for larger user bases
    });
    console.log(`✅ Found ${clerkUsers.data.length} users in Clerk.`);

    // 2. Fetch all user profiles from Directus
    console.log("📥 Fetching user profiles from Directus...");
    const directusUserProfiles = await directusRequest(
      "/items/user_profiles?limit=1000",
    );
    const directusUsersMap = new Map(
      directusUserProfiles.data.map((u) => [u.clerk_user_id, u]),
    );

    // 3. Fetch all stylist profiles from Directus
    console.log("📥 Fetching stylist profiles from Directus...");
    const directusStylistProfiles = await directusRequest(
      "/items/stylist_profiles?limit=1000",
    );
    const directusStylistsMap = new Map(
      directusStylistProfiles.data.map((s) => [s.clerk_user_id, s]),
    );

    let inconsistenciesFound = 0;
    let fixedCount = 0;

    // 4. Cross-check
    for (const clerkUser of clerkUsers.data) {
      const clerkId = clerkUser.id;
      const userType =
        clerkUser.publicMetadata?.userType ||
        clerkUser.unsafeMetadata?.userType ||
        "client";
      const email = clerkUser.emailAddresses[0]?.emailAddress;

      const hasUserProfile = directusUsersMap.has(clerkId);
      const hasStylistProfile = directusStylistsMap.has(clerkId);

      if (!hasUserProfile) {
        inconsistenciesFound++;
        console.warn(
          `⚠️ [MISSING USER PROFILE] User ${clerkId} (${email}) exists in Clerk but not in Directus.`,
        );

        // Auto-fix: Create missing user profile
        console.log(
          `⚙️  Attempting to fix: Creating user profile for ${clerkId}...`,
        );
        try {
          await directusRequest("/items/user_profiles", {
            method: "POST",
            body: JSON.stringify({
              clerk_user_id: clerkId,
              email: email || "",
              first_name: clerkUser.firstName || "",
              last_name: clerkUser.lastName || "",
              user_type: userType,
              status: "published",
            }),
          });
          fixedCount++;
          console.log(`✅ Fixed: User profile created for ${clerkId}`);
        } catch (e) {
          console.error(
            `❌ Failed to fix user profile for ${clerkId}:`,
            e.message,
          );
        }
      }

      if (userType === "stylist" && !hasStylistProfile) {
        inconsistenciesFound++;
        console.warn(
          `⚠️ [MISSING STYLIST PROFILE] User ${clerkId} (${email}) is marked as STYLIST but missing stylist_profile.`,
        );

        // Auto-fix: Create missing stylist profile
        console.log(
          `⚙️  Attempting to fix: Creating stylist profile for ${clerkId}...`,
        );
        try {
          await directusRequest("/items/stylist_profiles", {
            method: "POST",
            body: JSON.stringify({
              clerk_user_id: clerkId,
              first_name: clerkUser.firstName || "",
              last_name: clerkUser.lastName || "",
              business_name: clerkUser.firstName
                ? `${clerkUser.firstName} ${clerkUser.lastName || ""}`
                : "Stylist",
              status: "published",
              ratings: 5,
              total_reviews: 0,
              total_bookings: 0,
              is_featured: false,
              is_verified: false,
              is_online: true,
            }),
          });
          fixedCount++;
          console.log(`✅ Fixed: Stylist profile created for ${clerkId}`);
        } catch (e) {
          console.error(
            `❌ Failed to fix stylist profile for ${clerkId}:`,
            e.message,
          );
        }
      }
    }

    console.log("\n--- Sync Report ---");
    console.log(`Total Clerk Users Scanned: ${clerkUsers.data.length}`);
    console.log(`Inconsistencies Identified: ${inconsistenciesFound}`);
    console.log(`Inconsistencies Automatically Fixed: ${fixedCount}`);
    console.log("Audit Complete.");
  } catch (error) {
    console.error("❌ Sync failed:", error);
  }
}

syncClerkToDirectus();
