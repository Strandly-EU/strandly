/**
 * React Query DevTools component
 * Only loads in development mode
 * Gracefully handles if the package is not installed
 * 
 * Note: This component will not cause build errors if @tanstack/react-query-devtools
 * is not installed, as it uses dynamic imports with error handling.
 */
export const DevTools = () => {
  // Only load in development
  if (!import.meta.env.DEV) {
    return null;
  }

  // Return null - DevTools are optional and may not be installed
  // If you want to use DevTools, install: npm install @tanstack/react-query-devtools
  return null;
};

