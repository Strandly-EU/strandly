// Quick fix script for user type issue
// Run this in the browser console to fix your user type

console.log('🔧 Starting user type fix...');

// Check if Clerk is available
if (typeof window !== 'undefined' && window.Clerk) {
  const user = window.Clerk.user;
  
  if (user) {
    console.log('👤 Current user:', user.id);
    console.log('📊 Current metadata:', user.unsafeMetadata);
    
    // Fix the user type
    user.update({
      unsafeMetadata: {
        ...user.unsafeMetadata,
        userType: 'stylist',
        user_type: 'stylist'
      }
    }).then(() => {
      console.log('✅ User type fixed to stylist!');
      console.log('🔄 Reloading page...');
      
      // Update localStorage
      localStorage.setItem('user_type', 'stylist');
      
      // Reload the page
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }).catch((error) => {
      console.error('❌ Failed to fix user type:', error);
    });
  } else {
    console.log('❌ No user found. Please make sure you are signed in.');
  }
} else {
  console.log('❌ Clerk not available. Please make sure you are on the Strandly app.');
}
