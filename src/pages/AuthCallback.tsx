import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useToastSimple } from '@/hooks/use-toast-simple';

const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const toastNotifications = useToastSimple();

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Auth callback error:', error);
          toastNotifications.showError('Authentication failed');
          navigate('/login');
          return;
        }

        if (data.session) {
          toastNotifications.showSuccess('Login successful!');
          navigate('/');
        } else {
          toastNotifications.showError('No session found');
          navigate('/login');
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        toastNotifications.showError('Authentication failed');
        navigate('/login');
      }
    };

    handleAuthCallback();
  }, [navigate, toastNotifications]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-lg">Completing authentication...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
