// src/__tests__/mocks/directus-client.ts
// Mock implementation of directus-client for testing

import { vi } from 'vitest';

// Mock Directus SDK functions
export const mockReadItems = vi.fn();
export const mockCreateItem = vi.fn();
export const mockUpdateItem = vi.fn();
export const mockUploadFiles = vi.fn();
export const mockDeleteItem = vi.fn();

const mockDirectusClient = {
  request: vi.fn((action: any) => {
    if (action.method === 'readItems') {
      return mockReadItems(action.collection, action.query);
    }
    if (action.method === 'createItem') {
      return mockCreateItem(action.collection, action.item);
    }
    if (action.method === 'updateItem') {
      return mockUpdateItem(action.collection, action.key, action.item);
    }
    if (action.method === 'uploadFiles') {
      return mockUploadFiles(action.data);
    }
    if (action.method === 'deleteItem') {
      return mockDeleteItem(action.collection, action.key);
    }
    return Promise.resolve({});
  }),
  with: vi.fn(() => mockDirectusClient), // Allow chaining .with(rest())
};

// Mock the createDirectus function to return our mock client
const mockCreateDirectus = vi.fn(() => mockDirectusClient);
const mockRest = vi.fn();

// Export the mock client and functions for direct manipulation in tests
export default mockDirectusClient;
export { mockReadItems, mockCreateItem, mockUpdateItem, mockUploadFiles, mockDeleteItem, mockCreateDirectus, mockRest };
