import { logger } from '@/utils/logger';

import { useRef, useCallback } from 'react';

// Global navigation lock to prevent infinite loops
class NavigationLock {
  private static instance: NavigationLock;
  private isLocked = false;
  private lockTime = 0;
  private lockDuration = 5000; // 5 seconds

  static getInstance(): NavigationLock {
    if (!NavigationLock.instance) {
      NavigationLock.instance = new NavigationLock();
    }
    return NavigationLock.instance;
  }

  isNavigationLocked(): boolean {
    const now = Date.now();
    if (this.isLocked && (now - this.lockTime) > this.lockDuration) {
      this.isLocked = false;
    }
    return this.isLocked;
  }

  lockNavigation(): void {
    this.isLocked = true;
    this.lockTime = Date.now();
    logger.warn('🔒 Navigation locked to prevent infinite loops');
  }

  unlockNavigation(): void {
    this.isLocked = false;
    logger.debug('🔓 Navigation unlocked');
  }
}

export const useNavigationLock = () => {
  const lock = useRef(NavigationLock.getInstance());
  const lastNavigationRef = useRef<string | null>(null);
  const navigationCountRef = useRef(0);
  const lastNavigationTimeRef = useRef(Date.now());

  const canNavigate = useCallback((path: string): boolean => {
    const now = Date.now();
    const timeSinceLastNav = now - lastNavigationTimeRef.current;

    // Check if navigation is globally locked
    if (lock.current.isNavigationLocked()) {
      logger.warn('🔒 Navigation blocked by global lock');
      return false;
    }

    // Reset counts if more than 10 seconds have passed
    if (timeSinceLastNav > 10000) {
      navigationCountRef.current = 0;
      lastNavigationTimeRef.current = now;
    }

    // Check if we're trying to navigate to the same path
    if (lastNavigationRef.current === path) {
      logger.warn('🔒 Navigation blocked: already on this path');
      return false;
    }

    // Check for too many rapid navigations (max 3 per 10 seconds)
    if (navigationCountRef.current >= 3 && timeSinceLastNav < 10000) {
      logger.warn('🔒 Navigation blocked: too many rapid navigations');
      lock.current.lockNavigation();
      return false;
    }

    return true;
  }, []);

  const recordNavigation = useCallback((path: string): void => {
    lastNavigationRef.current = path;
    lastNavigationTimeRef.current = Date.now();
    navigationCountRef.current += 1;
  }, []);

  const lockNavigation = useCallback((): void => {
    lock.current.lockNavigation();
  }, []);

  const unlockNavigation = useCallback((): void => {
    lock.current.unlockNavigation();
  }, []);

  return {
    canNavigate,
    recordNavigation,
    lockNavigation,
    unlockNavigation,
  };
};
