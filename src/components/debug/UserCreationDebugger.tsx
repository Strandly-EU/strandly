import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import directus, { readItems } from '@/lib/directus-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface DirectusUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  clerk_user_id?: string;
  role?: string;
  date_created: string;
}

export const UserCreationDebugger = () => {
  const { user: clerkUser } = useUser();
  const [directusUsers, setDirectusUsers] = useState<DirectusUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDirectusUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const users = await directus.request(
        readItems('stylists', {
          fields: ['id','email','first_name','last_name','clerk_user_id','role','date_created'],
          sort: '-date_created',
          limit: 20
        })
      );
      setDirectusUsers(users as any);
      console.log('📊 Directus users:', users);
    } catch (err) {
      console.error('❌ Error fetching Directus users:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const createTestUser = async () => {
    if (!clerkUser) {
      setError('No Clerk user found');
      return;
    }

    console.log(`🔍 DEBUG: Manual User Creation Started`);
    console.log(`  - Clerk User ID: ${clerkUser.id}`);
    console.log(`  - Email: ${clerkUser.emailAddresses[0]?.emailAddress}`);
    console.log(`  - First Name: ${clerkUser.firstName}`);
    console.log(`  - Last Name: ${clerkUser.lastName}`);
    console.log(`  - User Type from Metadata: ${clerkUser.unsafeMetadata?.userType || clerkUser.publicMetadata?.userType || 'Not Set'}`);

    setLoading(true);
    setError(null);
    try {
      const userData = {
        clerk_user_id: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        first_name: clerkUser.firstName || '',
        last_name: clerkUser.lastName || '',
        // avatar: clerkUser.imageUrl, // Don't set avatar field - it expects a UUID file reference, not a URL
        verified: clerkUser.emailAddresses.some(e => e.verification.status === 'verified'),
        date_created: new Date().toISOString(),
        role: 'client',
      };

      console.log(`📝 DEBUG: Directus User Data`);
      console.log(`  - Data to be sent:`, JSON.stringify(userData, null, 2));
      console.log(`  - Collection: stylists`);

      const response = await directus.request(
        (directus as any).createItem('stylists', userData)
      );
      
      console.log(`✅ Test user created successfully!`);
      console.log(`  - Directus ID: ${(response as any).id}`);
      console.log(`  - Response:`, response);
      await fetchDirectusUsers(); // Refresh the list
    } catch (err) {
      console.error(`❌ Error creating test user:`, err);
      console.error(`  - Error type:`, typeof err);
      console.error(`  - Error message:`, (err as any)?.message);
      console.error(`  - Error details:`, (err as any)?.errors);
      console.error(`  - Full error:`, JSON.stringify(err, null, 2));
      setError(err instanceof Error ? err.message : 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectusUsers();
  }, []);

  return (
    <div className="container mx-auto p-8 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-cocoa-brown">
            User Creation Debugger
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Clerk User Info */}
          <div className="bg-warm-beige p-4 rounded-lg">
            <h3 className="font-semibold text-cocoa-brown mb-2">Current Clerk User:</h3>
            {clerkUser ? (
              <div className="text-sm text-cocoa-brown/80">
                <p><strong>ID:</strong> {clerkUser.id}</p>
                <p><strong>Email:</strong> {clerkUser.emailAddresses[0]?.emailAddress}</p>
                <p><strong>Name:</strong> {clerkUser.firstName} {clerkUser.lastName}</p>
                <p><strong>User Type:</strong> {String(clerkUser.unsafeMetadata?.userType || 'Not set')}</p>
              </div>
            ) : (
              <p className="text-cocoa-brown/80">No Clerk user found</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <Button 
              onClick={fetchDirectusUsers} 
              disabled={loading}
              className="bg-strandly-brown text-white hover:bg-strandly-brown/90"
            >
              {loading ? 'Loading...' : 'Refresh Directus Users'}
            </Button>
            <Button 
              onClick={createTestUser} 
              disabled={loading || !clerkUser}
              variant="outline"
              className="border-strandly-brown text-strandly-brown hover:bg-strandly-brown hover:text-white"
            >
              Create Test User in Directus
            </Button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              <strong>Error:</strong> {error}
            </div>
          )}

          {/* Directus Users List */}
          <div>
            <h3 className="font-semibold text-cocoa-brown mb-4">
              Directus Users ({directusUsers.length})
            </h3>
            {directusUsers.length === 0 ? (
              <p className="text-cocoa-brown/80">No users found in Directus</p>
            ) : (
              <div className="space-y-2">
                {directusUsers.map((user) => (
                  <div key={user.id} className="bg-white p-3 rounded border border-strandly-brown/20">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-cocoa-brown">
                          {user.first_name} {user.last_name}
                        </p>
                        <p className="text-sm text-cocoa-brown/80">{user.email}</p>
                        <p className="text-xs text-cocoa-brown/60">
                          ID: {user.id} | Role: {user.role || 'Not set'} | 
                          Clerk ID: {user.clerk_user_id || 'Not linked'}
                        </p>
                      </div>
                      <div className="text-xs text-cocoa-brown/60">
                        {new Date(user.date_created).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
