// Simple rate limiter to prevent excessive API calls
class RateLimiter {
  private calls: Map<string, number[]> = new Map();
  private readonly maxCalls: number;
  private readonly timeWindow: number;

  constructor(maxCalls: number = 5, timeWindow: number = 10000) {
    this.maxCalls = maxCalls;
    this.timeWindow = timeWindow;
  }

  canMakeCall(key: string): boolean {
    const now = Date.now();
    const calls = this.calls.get(key) || [];
    
    // Remove calls older than the time window
    const recentCalls = calls.filter(time => now - time < this.timeWindow);
    
    if (recentCalls.length >= this.maxCalls) {
      return false;
    }
    
    // Add current call
    recentCalls.push(now);
    this.calls.set(key, recentCalls);
    
    return true;
  }

  getTimeUntilNextCall(key: string): number {
    const calls = this.calls.get(key) || [];
    if (calls.length === 0) return 0;
    
    const oldestCall = Math.min(...calls);
    const timeUntilReset = this.timeWindow - (Date.now() - oldestCall);
    
    return Math.max(0, timeUntilReset);
  }

  reset(key: string): void {
    this.calls.delete(key);
  }

  resetAll(): void {
    this.calls.clear();
  }
}

// Create rate limiters for different API operations
export const userProfileRateLimiter = new RateLimiter(10, 30000); // 10 calls per 30 seconds
export const stylistDataRateLimiter = new RateLimiter(15, 30000); // 15 calls per 30 seconds

// Helper function to check if a call can be made
export const canMakeUserProfileCall = (userId: string): boolean => {
  return userProfileRateLimiter.canMakeCall(`user_profile_${userId}`);
};

export const canMakeStylistDataCall = (userId: string): boolean => {
  return stylistDataRateLimiter.canMakeCall(`stylist_data_${userId}`);
};

// Helper function to get time until next call
export const getTimeUntilNextUserProfileCall = (userId: string): number => {
  return userProfileRateLimiter.getTimeUntilNextCall(`user_profile_${userId}`);
};

export const getTimeUntilNextStylistDataCall = (userId: string): number => {
  return stylistDataRateLimiter.getTimeUntilNextCall(`stylist_data_${userId}`);
};

// Reset functions
export const resetUserProfileRateLimit = (userId: string): void => {
  userProfileRateLimiter.reset(`user_profile_${userId}`);
};

export const resetStylistDataRateLimit = (userId: string): void => {
  stylistDataRateLimiter.reset(`stylist_data_${userId}`);
};

export const resetAllRateLimits = (): void => {
  userProfileRateLimiter.resetAll();
  stylistDataRateLimiter.resetAll();
};
