import { createDirectus, rest, readItems, createItem, updateItem, deleteItem, uploadFiles, staticToken } from '@directus/sdk';

// Create proper URL for Directus SDK
const getDirectusUrl = () => {
  // In development, use the full URL
  if (import.meta.env.DEV) {
    return import.meta.env.VITE_DIRECTUS_URL || 'http://localhost:8055';
  }
  // In production, use the Directus server URL directly
  return import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
};

const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || '';

const directus = createDirectus(DIRECTUS_URL).with(rest());
const directusAdmin = createDirectus(DIRECTUS_URL).with(rest()).with(staticToken(DIRECTUS_TOKEN));

// Add auth methods to directus client
(directus as any).login = async (credentials: any) => {
  const response = await fetch(`${DIRECTUS_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  return response.json();
};

(directus as any).logout = async () => {
  const response = await fetch(`${DIRECTUS_URL}/auth/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  return response.json();
};

(directus as any).refresh = async () => {
  const response = await fetch(`${DIRECTUS_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  return response.json();
};

// (directusAdmin as any).setToken = async (token: string) => {
//   // Token is already set via staticToken
//   return Promise.resolve();
// };

(directusAdmin as any).logout = async () => {
  // Admin logout - just clear token
  return Promise.resolve();
};

// Add auth methods to directus client
(directus as any).login = async (credentials: { email: string; password: string }) => {
  const response = await fetch(`${DIRECTUS_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  return response.json();
};

(directus as any).logout = async () => {
  const response = await fetch(`${DIRECTUS_URL}/auth/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  return response.json();
};

(directus as any).refresh = async () => {
  const response = await fetch(`${DIRECTUS_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  return response.json();
};

export default directus;
export { directusAdmin, readItems, createItem, updateItem, deleteItem, uploadFiles };