const DIRECTUS_URL = "https://api.strandlyeu.com";
const DIRECTUS_TOKEN = "TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b";
const CLERK_USER_ID = "user_39nCBM7x6XR11ifE8WkcwNKkjtb";

async function checkUserProfile() {
  try {
    console.log(`Checking user profile for ${CLERK_USER_ID}...`);
    const url = `${DIRECTUS_URL}/items/user_profiles?filter[clerk_user_id][_eq]=${CLERK_USER_ID}`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${DIRECTUS_TOKEN}`,
      },
    });

    console.log("Response status:", response.status);
    const data = await response.json();

    if (response.ok) {
      console.log("Result:", JSON.stringify(data, null, 2));
    } else {
      console.log("Failed.");
      console.log("Error:", JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.error("Error:", error);
  }
}

checkUserProfile();
