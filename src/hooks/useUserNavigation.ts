import { logger } from '@/utils/logger';

import { useEffect, useRef } from 'react';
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
  const lastNavigationRef = useRef<string | null>(null);
  const navigationCountRef = useRef(0);
  const lastNavigationTimeRef = useRef(Date.now());
  const navigationWindowRef = useRef(0);

  useEffect(() => {
    if (isLoading) {
      logger.debug('🔄 Navigation: Still loading auth...');
      return; // wait for auth to resolve
    }

    const path = location.pathname;
    const userType = user?.userType;

    // Prevent infinite navigation loops
    if (lastNavigationRef.current === path) {
      logger.debug('🔄 Navigation: Already navigated to this path, skipping');
      return;
    }

    const now = Date.now();
    const timeSinceLastNav = now - lastNavigationTimeRef.current;
    
    // Reset counts if more than 10 seconds have passed
    if (timeSinceLastNav > 10000) {
      navigationCountRef.current = 0;
      navigationWindowRef.current = now;
    }
    
    // Update window if it's a new path
    if (lastNavigationRef.current !== path) {
      navigationCountRef.current = 0;
      navigationWindowRef.current = now;
    }

    // Prevent too many rapid navigations (max 2 per 10 seconds)
    if (navigationCountRef.current >= 2 && (now - navigationWindowRef.current) < 10000) {
      logger.debug('🔄 Navigation: Too many rapid navigations, stopping');
      return;
    }
    
    // Update last navigation time
    lastNavigationTimeRef.current = now;

    logger.debug('🧭 Navigation check:', { path, userType, isLoading, user, navigationCount: navigationCountRef.current });

    // If no user type from context, check localStorage fallback
    if (!userType) {
      logger.debug('❌ Navigation: No user type from context, checking localStorage fallback');
      
      // Check localStorage for user type
      const localStorageUserType = localStorage.getItem('user_type') as 'client' | 'stylist' | null;
      const hasStylistData = localStorage.getItem('stylistDataSynced') || localStorage.getItem('stylistOnboardingData');
      
      // If we have a user but no user_type in context, use localStorage
      if (user && localStorageUserType) {
        logger.debug('✅ Using localStorage user type for navigation:', localStorageUserType);
        // Continue with navigation logic using localStorageUserType as userType
        const effectiveUserType = localStorageUserType;
        
        // Map generic/edit/profile routes to role-specific destinations
        if (path === '/profile' || path === '/edit-profile') {
          if (effectiveUserType === 'stylist') {
            lastNavigationRef.current = '/edit-stylist-profile';
            navigationCountRef.current++;
            navigate('/edit-stylist-profile', { replace: true });
          } else {
            lastNavigationRef.current = '/edit-client-profile';
            navigationCountRef.current++;
            navigate('/edit-client-profile', { replace: true });
          }
          return;
        }

        // Special case: If user is on complete page and has stylist data, redirect to dashboard
        if (path === '/onboarding/stylist/complete') {
          if (hasStylistData) {
            logger.debug('🎯 Complete page detected with stylist data, redirecting to dashboard');
            lastNavigationRef.current = '/dashboard';
            navigationCountRef.current++;
            navigate('/dashboard', { replace: true });
            return;
          }
        }

        // Prevent role leakage between areas
        if (effectiveUserType === 'stylist') {
          const isAuth = path.startsWith('/login') || path.startsWith('/sign-up');
          const isOnboarding = path.startsWith('/onboarding');
          const isDashboardArea = path.startsWith('/dashboard') || path.startsWith('/edit-stylist-profile');
          const isPublicRoute = path === '/' || path === '/search' || path.startsWith('/stylists/') || path.startsWith('/blog');

          logger.debug('🎯 Stylist navigation check (localStorage):', { 
            path, 
            isAuth, 
            isOnboarding, 
            isDashboardArea,
            isPublicRoute,
            shouldRedirect: !isOnboarding && !isDashboardArea && !isPublicRoute && (isAuth || path.startsWith('/edit-client-profile'))
          });

          // From auth or client-only pages, send stylists to dashboard (unless onboarding or public routes)
          if (!isOnboarding && !isDashboardArea && !isPublicRoute && (isAuth || path.startsWith('/edit-client-profile'))) {
            logger.debug('✅ Redirecting stylist to dashboard (localStorage)');
            lastNavigationRef.current = '/dashboard';
            navigationCountRef.current++;
            navigate('/dashboard', { replace: true });
            return;
          }
          
          // If stylist is on root path and authenticated, redirect to dashboard
          if (path === '/' && user) {
            logger.debug('✅ Redirecting authenticated stylist from home to dashboard (localStorage)');
            lastNavigationRef.current = '/dashboard';
            navigationCountRef.current++;
            navigate('/dashboard', { replace: true });
            return;
          }
        } else if (effectiveUserType === 'client') {
          // Keep clients away from stylist-only routes
          const isStylistOnly = path.startsWith('/dashboard') || path.startsWith('/edit-stylist-profile');
          if (isStylistOnly) {
            lastNavigationRef.current = '/';
            navigationCountRef.current++;
            navigate('/', { replace: true });
            return;
          }
        }
        
        return;
      }
      
      // Only check localStorage on root path to minimize redirects when no user
      if (path === '/') {
        // Only redirect stylists, let clients stay on home page
        if ((localStorageUserType === 'stylist' && hasStylistData) || (!localStorageUserType && hasStylistData)) {
          logger.debug('✅ Redirecting stylist to dashboard using localStorage data');
          if (!localStorageUserType) {
            localStorage.setItem('user_type', 'stylist');
          }
          lastNavigationRef.current = '/dashboard';
          navigationCountRef.current++;
          navigate('/dashboard', { replace: true });
          return;
        }
      }
      
      return;
    }

    // Map generic/edit/profile routes to role-specific destinations
    if (path === '/profile' || path === '/edit-profile') {
      if (userType === 'stylist') {
        lastNavigationRef.current = '/edit-stylist-profile';
        navigationCountRef.current++;
        navigate('/edit-stylist-profile', { replace: true });
      } else {
        lastNavigationRef.current = '/edit-client-profile';
        navigationCountRef.current++;
        navigate('/edit-client-profile', { replace: true });
      }
      return;
    }

    // Special case: If user is on complete page and has stylist data, redirect to dashboard
    if (path === '/onboarding/stylist/complete') {
      const hasStylistData = localStorage.getItem('stylistOnboardingData') || localStorage.getItem('stylistDataSynced');
      if (hasStylistData) {
        logger.debug('🎯 Complete page detected with stylist data, redirecting to dashboard');
        lastNavigationRef.current = '/dashboard';
        navigationCountRef.current++;
        navigate('/dashboard', { replace: true });
        return;
      }
    }

    // Prevent role leakage between areas
    if (userType === 'stylist') {
      const isAuth = path.startsWith('/login') || path.startsWith('/sign-up');
      const isOnboarding = path.startsWith('/onboarding');
      const isDashboardArea = path.startsWith('/dashboard') || path.startsWith('/edit-stylist-profile');
      const isPublicRoute = path === '/' || path === '/search' || path.startsWith('/stylists/') || path.startsWith('/blog');

      logger.debug('🎯 Stylist navigation check:', { 
        path, 
        isAuth, 
        isOnboarding, 
        isDashboardArea,
        isPublicRoute,
        shouldRedirect: !isOnboarding && !isDashboardArea && !isPublicRoute && (isAuth || path.startsWith('/edit-client-profile'))
      });

      // From auth or client-only pages, send stylists to dashboard (unless onboarding or public routes)
      if (!isOnboarding && !isDashboardArea && !isPublicRoute && (isAuth || path.startsWith('/edit-client-profile'))) {
        logger.debug('✅ Redirecting stylist to dashboard');
        lastNavigationRef.current = '/dashboard';
        navigationCountRef.current++;
        navigate('/dashboard', { replace: true });
        return;
      }
      
      // If stylist is on root path and authenticated, redirect to dashboard
      if (path === '/' && user) {
        logger.debug('✅ Redirecting authenticated stylist from home to dashboard');
        lastNavigationRef.current = '/dashboard';
        navigationCountRef.current++;
        navigate('/dashboard', { replace: true });
        return;
      }
    } else if (userType === 'client') {
      // Keep clients away from stylist-only routes
      const isStylistOnly = path.startsWith('/dashboard') || path.startsWith('/edit-stylist-profile');
      if (isStylistOnly) {
        lastNavigationRef.current = '/';
        navigationCountRef.current++;
        navigate('/', { replace: true });
        return;
      }
      // If client lands on auth success or home variants, prefer discovery (/)
      if (path === '/login' || path === '/sign-up') return; // let auth flow finish
    }
'' }, [user, isLoading, location]);
};

// Controller that can be mounted once near the app root to enforce rules globally
export const NavigationController = () => {
  useUserNavigation();
  return null;
};


