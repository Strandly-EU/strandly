// Simple test to verify authentication setup
console.log('Testing authentication setup...');

// Test environment variables
console.log('VITE_DIRECTUS_URL:', import.meta.env.VITE_DIRECTUS_URL);
console.log('VITE_DIRECTUS_TOKEN:', import.meta.env.VITE_DIRECTUS_TOKEN ? 'Set' : 'Not set');

// Test Directus SDK import
try {
  const { createDirectus, rest, authentication } = await import('@directus/sdk');
  console.log('✅ Directus SDK imported successfully');
  
  // Test Directus client creation
  const directusUrl = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
  const directus = createDirectus(directusUrl)
    .with(rest())
    .with(authentication());
  
  console.log('✅ Directus client created successfully');
  console.log('Directus URL:', directusUrl);
  
} catch (error) {
  console.error('❌ Error with Directus SDK:', error);
}

console.log('Authentication setup test completed.');

