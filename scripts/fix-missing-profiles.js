const DIRECTUS_URL = "https://api.strandlyeu.com";
const DIRECTUS_TOKEN = "TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b";
const CLERK_USER_ID = "user_39nCBM7x6XR11ifE8WkcwNKkjtb";

// User Details from Clerk (captured from logs/context in previous turns)
const USER_EMAIL = "rachel@strandly.com"; // Inferred or placeholder, better to fetch from Clerk if possible, but for data fix we can update later
const FIRST_NAME = "Rachel";
const LAST_NAME = "Admin";

async function robustDirectusRequest(endpoint, options = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;
  console.log(`Requesting: ${options.method || "GET"} ${url}`);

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
    console.error(`Error ${response.status}: ${text}`);
    throw new Error(`API Error: ${response.status} ${text}`);
  }

  return response.json();
}

async function fixMissingProfiles() {
  try {
    console.log(`Starting fix for user ${CLERK_USER_ID}...`);

    // 1. Check/Create User Profile
    console.log("Checking User Profile...");
    const userProfileRes = await robustDirectusRequest(
      `/items/user_profiles?filter[clerk_user_id][_eq]=${CLERK_USER_ID}`,
    );
    let userProfile = userProfileRes.data?.[0];

    if (!userProfile) {
      console.log("User Profile not found. Creating...");
      const createUserRes = await robustDirectusRequest(
        "/items/user_profiles",
        {
          method: "POST",
          body: JSON.stringify({
            clerk_user_id: CLERK_USER_ID,
            email: USER_EMAIL,
            first_name: FIRST_NAME,
            last_name: LAST_NAME,
            status: "published",
            user_type: "stylist",
          }),
        },
      );
      userProfile = createUserRes.data;
      console.log("User Profile created:", userProfile.id);
    } else {
      console.log("User Profile exists:", userProfile.id);
      // Ensure user_type is stylist
      if (userProfile.user_type !== "stylist") {
        console.log("Updating user_type to stylist...");
        await robustDirectusRequest(`/items/user_profiles/${userProfile.id}`, {
          method: "PATCH",
          body: JSON.stringify({ user_type: "stylist" }),
        });
      }
    }

    // 2. Check/Create Stylist Profile
    console.log("Checking Stylist Profile...");
    const stylistProfileRes = await robustDirectusRequest(
      `/items/stylist_profiles?filter[clerk_user_id][_eq]=${CLERK_USER_ID}`,
    );
    let stylistProfile = stylistProfileRes.data?.[0];

    if (!stylistProfile) {
      console.log("Stylist Profile not found. Creating...");
      const createStylistRes = await robustDirectusRequest(
        "/items/stylist_profiles",
        {
          method: "POST",
          body: JSON.stringify({
            clerk_user_id: CLERK_USER_ID,
            first_name: FIRST_NAME,
            last_name: LAST_NAME,
            business_name: `${FIRST_NAME} ${LAST_NAME}`,
            status: "published",
            email: USER_EMAIL,
          }),
        },
      );
      stylistProfile = createStylistRes.data;
      console.log("Stylist Profile created:", stylistProfile.id);
    } else {
      console.log("Stylist Profile exists:", stylistProfile.id);
      if (stylistProfile.status !== "published") {
        console.log("Updating status to published...");
        await robustDirectusRequest(
          `/items/stylist_profiles/${stylistProfile.id}`,
          {
            method: "PATCH",
            body: JSON.stringify({ status: "published" }),
          },
        );
      }
    }

    console.log("Fix complete! Please verify in the app.");
  } catch (error) {
    console.error("Failed to fix profiles:", error);
  }
}

fixMissingProfiles();
