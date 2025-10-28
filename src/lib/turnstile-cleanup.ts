import { logger } from '@/utils/logger';

// Turnstile cleanup utility to prevent multiple instances
export class TurnstileCleanup {
  private static instance: TurnstileCleanup;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private isCleaning = false;

  private constructor() {
    this.initializeCleanup();
  }

  public static getInstance(): TurnstileCleanup {
    if (!TurnstileCleanup.instance) {
      TurnstileCleanup.instance = new TurnstileCleanup();
    }
    return TurnstileCleanup.instance;
  }

  private initializeCleanup() {
    // Clean up Turnstile widgets every 2 seconds
    this.cleanupInterval = setInterval(() => {
      this.cleanupMultipleTurnstileWidgets();
    }, 2000);

    // Clean up on page unload
    window.addEventListener('beforeunload', () => {
      this.cleanupAllTurnstileWidgets();
    });

    // Clean up on visibility change (when user switches tabs)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.cleanupAllTurnstileWidgets();
      }
    });
  }

  private cleanupMultipleTurnstileWidgets() {
    if (this.isCleaning) return;
    
    this.isCleaning = true;
    
    try {
      const turnstileWidgets = document.querySelectorAll('[data-cf-turnstile]');
      
      if (turnstileWidgets.length > 1) {
        logger.warn(`🧹 Cleaning up ${turnstileWidgets.length} Turnstile widgets (keeping only the first one)`);
        
        // Keep only the first widget, remove the rest
        for (let i = 1; i < turnstileWidgets.length; i++) {
          const widget = turnstileWidgets[i];
          if (widget.parentNode) {
            widget.parentNode.removeChild(widget);
          }
        }
      }
    } catch (error) {
      logger.warn('⚠️ Error during Turnstile cleanup:', error);
    } finally {
      this.isCleaning = false;
    }
  }

  private cleanupAllTurnstileWidgets() {
    try {
      const turnstileWidgets = document.querySelectorAll('[data-cf-turnstile]');
      turnstileWidgets.forEach(widget => {
        if (widget.parentNode) {
          widget.parentNode.removeChild(widget);
        }
      });
      
      // Also clean up any Turnstile scripts
      const turnstileScripts = document.querySelectorAll('script[src*="turnstile"]');
      turnstileScripts.forEach(script => {
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      });
    } catch (error) {
      logger.warn('⚠️ Error during Turnstile cleanup:', error);
    }
  }

  public forceCleanup() {
    this.cleanupAllTurnstileWidgets();
  }

  public destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.cleanupAllTurnstileWidgets();
  }
}

// Initialize global Turnstile cleanup
export const turnstileCleanup = TurnstileCleanup.getInstance();

// Export cleanup function for manual use
export const cleanupTurnstile = () => {
  turnstileCleanup.forceCleanup();
};
