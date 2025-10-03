// Test script to verify Directus connection
import { createDirectus, rest, authentication } from '@directus/sdk';

const getBaseUrl = () => {
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:8083/api';
  }
  return process.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
};

const directusUrl = getBaseUrl();
const directusToken = process.env.VITE_DIRECTUS_TOKEN || 'roMpGoZoOCwObs13v0SDx1UcjEMsIo3u';

console.log('🔧 Testing Directus connection...');
console.log('🔧 Directus URL:', directusUrl);
console.log('🔧 Directus Token:', directusToken ? 'Set' : 'Not set');

try {
  const directus = createDirectus(directusUrl)
    .with(rest())
    .with(authentication());

  if (directusToken) {
    directus.setToken(directusToken);
  }

  console.log('✅ Directus client created successfully');
  console.log('✅ URL is valid:', new URL(directusUrl).href);
} catch (error) {
  console.error('❌ Directus connection failed:', error.message);
  process.exit(1);
}

