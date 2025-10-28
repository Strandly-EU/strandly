import { logger } from '@/utils/logger';

import { useRef, useCallback } from 'react';

// Global authentication state lock to prevent infinite loops
class AuthStateLock {
  private static instance: AuthStateLock;
  private isLocked = false;
  private lockTime = 0;
  private lockDuration = 10000; // 10 seconds
  private lastAction = '';
  private actionCount = 0;
  private maxActions = 5;

  static getInstance(): AuthStateLock {
    if (!AuthStateLock.instance) {
      AuthStateLock.instance = new AuthStateLock();
    }
    return AuthStateLock.instance;
  }

  isAuthStateLocked(): boolean {
    const now = Date.now();
    if (this.isLocked && (now - this.lockTime) > this.lockDuration) {
      this.isLocked = false;
      this.actionCount = 0;
      this.lastAction = '';
    }
    return this.isLocked;
  }

  canPerformAction(action: string): boolean {
    const now = Date.now();
    
    // Reset if lock expired
    if (this.isLocked && (now - this.lockTime) > this.lockDuration) {
      this.isLocked = false;
      this.actionCount = 0;
      this.lastAction = '';
    }

    // If locked, block all actions
    if (this.isLocked) {
      return false;
    }

    // If same action repeated too many times, lock
    if (this.lastAction === action && this.actionCount >= this.maxActions) {
      this.lockAuthState();
      return false;
    }

    return true;
  }

  recordAction(action: string): void {
    const now = Date.now();
    
    // Reset if lock expired
    if (this.isLocked && (now - this.lockTime) > this.lockDuration) {
      this.isLocked = false;
      this.actionCount = 0;
      this.lastAction = '';
    }

    if (this.lastAction === action) {
      this.actionCount++;
    } else {
      this.actionCount = 1;
      this.lastAction = action;
    }

    logger.debug(`🔒 AuthStateLock: Action '${action}' recorded (count: ${this.actionCount})`);
  }

  lockAuthState(): void {
    this.isLocked = true;
    this.lockTime = Date.now();
    logger.warn('🔒 AuthStateLock: Authentication state locked to prevent infinite loops');
  }

  unlockAuthState(): void {
    this.isLocked = false;
    this.actionCount = 0;
    this.lastAction = '';
    logger.debug('🔓 AuthStateLock: Authentication state unlocked');
  }
}

export const useAuthStateLock = () => {
  const lock = useRef(AuthStateLock.getInstance());

  const canPerformAction = useCallback((action: string): boolean => {
    return lock.current.canPerformAction(action);
  }, []);

  const recordAction = useCallback((action: string): void => {
    lock.current.recordAction(action);
  }, []);

  const lockAuthState = useCallback((): void => {
    lock.current.lockAuthState();
  }, []);

  const unlockAuthState = useCallback((): void => {
    lock.current.unlockAuthState();
  }, []);

  const isAuthStateLocked = useCallback((): boolean => {
    return lock.current.isAuthStateLocked();
  }, []);

  return {
    canPerformAction,
    recordAction,
    lockAuthState,
    unlockAuthState,
    isAuthStateLocked
  };
};
