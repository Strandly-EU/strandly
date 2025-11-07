import { lazy, Suspense } from 'react';

/**
 * React Query DevTools component
 * Only loads in development mode
 * Gracefully handles if the package is not installed
 */
const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools')
        .then((mod) => ({
          default: mod.ReactQueryDevtools,
        }))
        .catch(() => ({
          default: () => null, // Fallback if not installed
        }))
    )
  : () => null;

export const DevTools = () => {
  if (!import.meta.env.DEV) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <ReactQueryDevtools initialIsOpen={false} />
    </Suspense>
  );
};

