const DIRECTUS_URL = "https://api.strandlyeu.com";
const DIRECTUS_TOKEN = "TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b";
const CLERK_USER_ID = "user_39nCBM7x6XR11ifE8WkcwNKkjtb";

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
    throw new Error(`API Error: ${response.status} ${text}`);
  }

  return response.json();
}

async function verifyFix() {
  try {
    console.log(`Starting verification for user ${CLERK_USER_ID}...`);

    // 1. Verify User Profile
    console.log("\n--- Step 1: Verify User Profile ---");
    const userProfileRes = await robustDirectusRequest(
      `/items/user_profiles?filter[clerk_user_id][_eq]=${CLERK_USER_ID}`,
    );
    const userProfile = userProfileRes.data?.[0];

    if (!userProfile) {
      throw new Error("User Profile NOT FOUND");
    }
    console.log("✅ User Profile found:", userProfile.id);
    console.log("Status:", userProfile.status);
    console.log("User Type:", userProfile.user_type);

    if (userProfile.status !== "published")
      throw new Error("User profile is not published");
    if (userProfile.user_type !== "stylist")
      throw new Error("User type is not stylist");

    // 2. Verify Stylist Profile
    console.log("\n--- Step 2: Verify Stylist Profile ---");
    const stylistProfileRes = await robustDirectusRequest(
      `/items/stylist_profiles?filter[clerk_user_id][_eq]=${CLERK_USER_ID}`,
    );
    const stylistProfile = stylistProfileRes.data?.[0];

    if (!stylistProfile) {
      throw new Error("Stylist Profile NOT FOUND");
    }
    console.log("✅ Stylist Profile found:", stylistProfile.id);
    console.log("Status:", stylistProfile.status);
    console.log("Business Name:", stylistProfile.business_name);

    if (stylistProfile.status !== "published")
      throw new Error("Stylist profile is not published");

    // 3. Simulate Update (Patch)
    console.log("\n--- Step 3: Simulate Update (Patch) ---");
    // We'll update the 'headline' field as a safe test
    const testHeadline = `Verified Fix at ${new Date().toISOString()}`;
    console.log(`Attempting to update headline to: "${testHeadline}"`);

    const updateRes = await robustDirectusRequest(
      `/items/stylist_profiles/${stylistProfile.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ headline: testHeadline }),
      },
    );

    if (updateRes.data?.headline === testHeadline) {
      console.log("✅ Update successful! The profile is writable.");
    } else {
      throw new Error("Update failed: headline does not match");
    }

    console.log("\n🌟 ALL TESTS PASSED! The fix is verified.");
  } catch (error) {
    console.error("\n❌ VERIFICATION FAILED:", error.message);
    process.exit(1);
  }
}

verifyFix();
