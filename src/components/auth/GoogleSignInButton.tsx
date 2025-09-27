import { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/FinalAuthContext';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

interface GoogleSignInButtonProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
  className?: string;
}

declare global {
  interface Window {
    google: any;
    handleSignInWithGoogle: (response: any) => void;
  }
}

const GoogleSignInButton = ({ onSuccess, onError, className = "" }: GoogleSignInButtonProps) => {
  const { signInWithGoogle, isLoading } = useAuth();

  const handleGoogleSignIn = async () => {
    try {
      console.log('🚀 Starting Google OAuth flow...');
      await signInWithGoogle();
      // The OAuth flow will redirect to /auth/callback, then to home
      // onSuccess will be called after the redirect completes
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to sign in with Google';
      onError?.(errorMessage);
    }
  };

  return (
    <div className={className}>
      <Button
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
        variant="outline"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <img src="https://www.svgrepo.com/show/355037/google.svg" alt="Google" className="h-5 w-5" />
        )}
        Sign in with Google
      </Button>
    </div>
  );
};

export default GoogleSignInButton;
