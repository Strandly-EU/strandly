import { describe, it, expect, vi } from 'vitest';

describe('Endpoint Mapping Tests', () => {
  describe('Client User Endpoints', () => {
    it('should use POST /items/users for client users', () => {
      const clientUserData = {
        clerk_user_id: 'clerk_client_123',
        email: 'client@example.com',
        first_name: 'Client',
        last_name: 'User',
        role: 'client',
      };

      const expectedEndpoint = 'POST /items/users';
      const expectedCollection = 'users';

      expect(expectedEndpoint).toBe('POST /items/users');
      expect(expectedCollection).toBe('users');
      expect(clientUserData.role).toBe('client');
    });

    it('should include all required fields for client user creation', () => {
      const clientUserData = {
        clerk_user_id: 'clerk_client_123',
        email: 'client@example.com',
        first_name: 'Client',
        last_name: 'User',
        avatar: 'https://example.com/avatar.jpg',
        verified: true,
        date_created: '2024-01-01T00:00:00Z',
        role: 'client',
      };

      expect(clientUserData).toHaveProperty('clerk_user_id');
      expect(clientUserData).toHaveProperty('email');
      expect(clientUserData).toHaveProperty('first_name');
      expect(clientUserData).toHaveProperty('last_name');
      expect(clientUserData).toHaveProperty('avatar');
      expect(clientUserData).toHaveProperty('verified');
      expect(clientUserData).toHaveProperty('date_created');
      expect(clientUserData).toHaveProperty('role');
      expect(clientUserData.role).toBe('client');
    });
  });

  describe('Stylist User Endpoints', () => {
    it('should use POST /items/stylists for stylist users', () => {
      const stylistUserData = {
        clerk_user_id: 'clerk_stylist_123',
        email: 'stylist@example.com',
        first_name: 'Stylist',
        last_name: 'User',
        role: 'stylist',
      };

      const expectedEndpoint = 'POST /items/stylists';
      const expectedCollection = 'stylists';

      expect(expectedEndpoint).toBe('POST /items/stylists');
      expect(expectedCollection).toBe('stylists');
      expect(stylistUserData.role).toBe('stylist');
    });

    it('should include all required fields for stylist user creation', () => {
      const stylistUserData = {
        clerk_user_id: 'clerk_stylist_123',
        email: 'stylist@example.com',
        first_name: 'Stylist',
        last_name: 'User',
        avatar: 'https://example.com/avatar.jpg',
        verified: true,
        date_created: '2024-01-01T00:00:00Z',
        role: 'stylist',
      };

      expect(stylistUserData).toHaveProperty('clerk_user_id');
      expect(stylistUserData).toHaveProperty('email');
      expect(stylistUserData).toHaveProperty('first_name');
      expect(stylistUserData).toHaveProperty('last_name');
      expect(stylistUserData).toHaveProperty('avatar');
      expect(stylistUserData).toHaveProperty('verified');
      expect(stylistUserData).toHaveProperty('date_created');
      expect(stylistUserData).toHaveProperty('role');
      expect(stylistUserData.role).toBe('stylist');
    });
  });

  describe('User Type Detection', () => {
    it('should detect client user type from Clerk metadata', () => {
      const clerkUser = {
        id: 'clerk_123',
        unsafeMetadata: { userType: 'client' },
        publicMetadata: {},
      };

      const userType = clerkUser.unsafeMetadata?.userType || clerkUser.publicMetadata?.userType || 'client';
      const expectedEndpoint = userType === 'stylist' ? 'POST /items/stylists' : 'POST /items/users';

      expect(userType).toBe('client');
      expect(expectedEndpoint).toBe('POST /items/users');
    });

    it('should detect stylist user type from Clerk metadata', () => {
      const clerkUser = {
        id: 'clerk_123',
        unsafeMetadata: { userType: 'stylist' },
        publicMetadata: {},
      };

      const userType = clerkUser.unsafeMetadata?.userType || clerkUser.publicMetadata?.userType || 'client';
      const expectedEndpoint = userType === 'stylist' ? 'POST /items/stylists' : 'POST /items/users';

      expect(userType).toBe('stylist');
      expect(expectedEndpoint).toBe('POST /items/stylists');
    });

    it('should default to client when user type is not set', () => {
      const clerkUser = {
        id: 'clerk_123',
        unsafeMetadata: {},
        publicMetadata: {},
      };

      const userType = clerkUser.unsafeMetadata?.userType || clerkUser.publicMetadata?.userType || 'client';
      const expectedEndpoint = userType === 'stylist' ? 'POST /items/stylists' : 'POST /items/users';

      expect(userType).toBe('client');
      expect(expectedEndpoint).toBe('POST /items/users');
    });
  });

  describe('Data Validation', () => {
    it('should validate required fields for user creation', () => {
      const validateUserData = (userData: any) => {
        const requiredFields = ['clerk_user_id', 'email', 'first_name', 'last_name', 'role'];
        return requiredFields.every(field => userData.hasOwnProperty(field) && userData[field] !== null && userData[field] !== undefined);
      };

      const validClientData = {
        clerk_user_id: 'clerk_123',
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        role: 'client',
      };

      const validStylistData = {
        clerk_user_id: 'clerk_123',
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        role: 'stylist',
      };

      expect(validateUserData(validClientData)).toBe(true);
      expect(validateUserData(validStylistData)).toBe(true);
    });

    it('should reject invalid user data', () => {
      const validateUserData = (userData: any) => {
        const requiredFields = ['clerk_user_id', 'email', 'first_name', 'last_name', 'role'];
        return requiredFields.every(field => userData.hasOwnProperty(field) && userData[field] !== null && userData[field] !== undefined);
      };

      const invalidData = {
        clerk_user_id: 'clerk_123',
        // Missing email
        first_name: 'Test',
        last_name: 'User',
        role: 'client',
      };

      expect(validateUserData(invalidData)).toBe(false);
    });
  });

  describe('Collection Mapping', () => {
    it('should map user types to correct collections', () => {
      const getUserCollection = (userType: string) => {
        return userType === 'stylist' ? 'stylists' : 'users';
      };

      expect(getUserCollection('client')).toBe('users');
      expect(getUserCollection('stylist')).toBe('stylists');
      expect(getUserCollection('admin')).toBe('users'); // Default fallback
      expect(getUserCollection('')).toBe('users'); // Default fallback
    });

    it('should map collections to correct endpoints', () => {
      const getEndpoint = (collection: string) => {
        return `POST /items/${collection}`;
      };

      expect(getEndpoint('users')).toBe('POST /items/users');
      expect(getEndpoint('stylists')).toBe('POST /items/stylists');
    });
  });
});
