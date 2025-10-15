import { useState, useEffect } from 'react';

interface AssetLoadingState {
  isLoading: boolean;
  hasError: boolean;
  retryCount: number;
}

export const useAssetLoading = () => {
  const [state, setState] = useState<AssetLoadingState>({
    isLoading: true,
    hasError: false,
    retryCount: 0,
  });

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let retryTimeoutId: NodeJS.Timeout | undefined;

    const checkAssetsLoaded = () => {
      // Check if critical assets are loaded
      const criticalAssets = [
        'index.css',
        'index-',
        'vendor-',
        'ui-',
        'router-'
      ];

      const loadedAssets = Array.from(document.querySelectorAll('link[rel="stylesheet"], script[src]'))
        .map(el => el.getAttribute('href') || el.getAttribute('src') || '')
        .filter(src => src.includes('/assets/'));

      const allCriticalAssetsLoaded = criticalAssets.every(asset => 
        loadedAssets.some(loaded => loaded.includes(asset))
      );

      if (allCriticalAssetsLoaded) {
        setState(prev => ({ ...prev, isLoading: false, hasError: false }));
        return;
      }

      // Check for 429 errors
      const has429Errors = loadedAssets.some(() => {
        // This is a simplified check - in a real implementation, you'd track failed requests
        return false;
      });

      if (has429Errors && state.retryCount < 3) {
        setState(prev => ({ 
          ...prev, 
          hasError: true, 
          retryCount: prev.retryCount + 1 
        }));

        // Retry after delay - disabled to prevent app glitching
        // retryTimeoutId = setTimeout(() => {
        //   window.location.reload();
        // }, 2000 * (state.retryCount + 1));
      } else if (state.retryCount >= 3) {
        setState(prev => ({ ...prev, hasError: true }));
      }
    };

    // Initial check
    timeoutId = setTimeout(checkAssetsLoaded, 1000);

    // Check periodically
    const intervalId = setInterval(checkAssetsLoaded, 2000);

    // Cleanup
    return () => {
      clearTimeout(timeoutId);
      if (retryTimeoutId) clearTimeout(retryTimeoutId);
      clearInterval(intervalId);
    };
  }, [state.retryCount]);

  const retry = () => {
    setState(prev => ({ ...prev, retryCount: 0, hasError: false, isLoading: true }));
    // Disabled window.location.reload() to prevent app glitching
    // window.location.reload();
  };

  return {
    ...state,
    retry,
  };
};
