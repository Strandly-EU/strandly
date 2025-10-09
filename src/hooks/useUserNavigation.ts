import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext';

// Centralized role-aware navigation for Strandly
// - Stylists → dashboard by default
// - Clients → discovery (home) by default
// - Edit routes map to role-specific editors
export const useUserNavigation = () => {
  const { user, isLoading } = useUnifiedAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isLoading) {
      console.log('🔄 Navigation: Still loading auth...');
      return; // wait for auth to resolve
    }

    const path = location.pathname;
    const userType = user?.user_type;

    console.log('🧭 Navigation check:', { path, userType, isLoading });

    // If unauthenticated, do nothing - public routes handle themselves
    if (!userType) {
      console.log('❌ Navigation: No user type, skipping navigation logic');
      return;
    }

    // Map generic/edit/profile routes to role-specific destinations
    if (path === '/profile' || path === '/edit-profile') {
      if (userType === 'stylist') {
        navigate('/edit-stylist-profile', { replace: true });
      } else {
        navigate('/edit-client-profile', { replace: true });
      }
      return;
    }

    // Special case: If user is on complete page and has stylist data, redirect to dashboard
    if (path === '/onboarding/stylist/complete') {
      const hasStylistData = localStorage.getItem('stylistOnboardingData') || localStorage.getItem('stylistDataSynced');
      if (hasStylistData) {
        console.log('🎯 Complete page detected with stylist data, redirecting to dashboard');
        navigate('/dashboard', { replace: true });
        return;
      }
    }

    // Prevent role leakage between areas
    if (userType === 'stylist') {
      const isAuth = path.startsWith('/login') || path.startsWith('/sign-up');
      const isOnboarding = path.startsWith('/onboarding');
      const isDashboardArea = path.startsWith('/dashboard') || path.startsWith('/edit-stylist-profile');

      console.log('🎯 Stylist navigation check:', { 
        path, 
        isAuth, 
        isOnboarding, 
        isDashboardArea,
        shouldRedirect: !isOnboarding && !isDashboardArea && (isAuth || path === '/' || path.startsWith('/edit-client-profile'))
      });

      // From auth or home or client-only pages, send stylists to dashboard (unless onboarding)
      if (!isOnboarding && !isDashboardArea && (isAuth || path === '/' || path.startsWith('/edit-client-profile'))) {
        console.log('✅ Redirecting stylist to dashboard');
        navigate('/dashboard', { replace: true });
        return;
      }
    } else if (userType === 'client') {
      // Keep clients away from stylist-only routes
      const isStylistOnly = path.startsWith('/dashboard') || path.startsWith('/edit-stylist-profile');
      if (isStylistOnly) {
        navigate('/', { replace: true });
        return;
      }
      // If client lands on auth success or home variants, prefer discovery (/)
      if (path === '/login' || path === '/sign-up') return; // let auth flow finish
    }
  }, [user?.user_type, isLoading, location.pathname, navigate]);
};

// Controller that can be mounted once near the app root to enforce rules globally
export const NavigationController = () => {
  useUserNavigation();
  return null;
};


