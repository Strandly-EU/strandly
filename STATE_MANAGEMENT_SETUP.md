# State Management Setup

This document describes the state management configuration for the Strandly application.

## Overview

The application uses **TanStack Query (React Query)** for server state management. This provides:
- Automatic caching and background refetching
- Optimistic updates
- Error handling and retry logic
- Loading states management
- Cache invalidation

## Configuration

### Centralized QueryClient

The QueryClient is configured centrally in `src/lib/query-client.ts` with the following defaults:

#### Query Defaults
- **Stale Time**: 5 minutes - Data is considered fresh for 5 minutes
- **Garbage Collection Time**: 10 minutes - Unused data is cleaned up after 10 minutes
- **Retry Logic**: 
  - Up to 3 retries for queries
  - Exponential backoff (1s, 2s, 4s, max 30s)
  - No retry on authentication/permission errors (401, 403)
- **Refetch Behavior**:
  - `refetchOnWindowFocus`: false (better UX)
  - `refetchOnReconnect`: true (refresh on network reconnect)
  - `refetchOnMount`: true (refresh if data is stale)

#### Mutation Defaults
- **Retry Logic**:
  - Up to 2 retries for mutations
  - Exponential backoff
  - No retry on authentication/permission errors

### Usage

All App components (`App.tsx`, `SecureApp.tsx`, `AppSimple.tsx`) use the centralized QueryClient:

```typescript
import { queryClient } from "@/lib/query-client";

<QueryClientProvider client={queryClient}>
  {/* App content */}
</QueryClientProvider>
```

## Hooks Pattern

All data-fetching hooks follow this pattern:

### Query Hooks
```typescript
const { data, isLoading, error, refetch } = useQuery({
  queryKey: ['resource-name', id],
  queryFn: async () => {
    // Fetch data
  },
  enabled: !!id, // Conditional fetching
  staleTime: 5 * 60 * 1000,
  gcTime: 10 * 60 * 1000,
});
```

### Mutation Hooks
```typescript
const mutation = useMutation({
  mutationFn: async (data) => {
    // Perform mutation
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['resource-name'] });
  },
  onError: (error) => {
    // Handle error
  },
});
```

## Key Hooks

### Data Fetching
- `useServices(stylistId)` - Fetch and manage stylist services
- `useReviews(stylistId)` - Fetch and manage reviews
- `useClientProfile()` - Fetch client profile data
- `useStylistProfile()` - Fetch stylist profile data
- `useStylistServices()` - Fetch stylist services
- `useBusinessHours()` - Fetch business hours
- `usePortfolio()` - Fetch portfolio images

### Mutations
- `useUpdateClientProfile()` - Update client profile
- `useUpdateStylistProfile()` - Update stylist profile
- `useCreateService()` - Create new service
- `useUpdateService()` - Update service
- `useDeleteService()` - Delete service
- `useUploadPortfolioImage()` - Upload portfolio image

### Optimistic Updates
- `useOptimisticServices()` - Provides optimistic updates for services
- Used in `useServices()` hook for better UX

## Cache Invalidation

Proper cache invalidation ensures data consistency:

```typescript
// Invalidate specific query
queryClient.invalidateQueries({ queryKey: ['stylistServices', stylistId] });

// Invalidate multiple related queries
queryClient.invalidateQueries({ queryKey: ['stylistData'] });
queryClient.invalidateQueries({ queryKey: ['stylists'] });
```

## Development Tools

### React Query DevTools

The app includes React Query DevTools for development (only loads in dev mode):

```typescript
import { DevTools } from "./components/ReactQueryDevtools";

<DevTools />
```

To install DevTools (optional):
```bash
npm install --save-dev @tanstack/react-query-devtools
```

The DevTools component gracefully handles if the package is not installed.

## Best Practices

1. **Query Keys**: Use consistent, hierarchical query keys
   - `['resource-name', id]` for single resources
   - `['resource-name', filters]` for filtered lists

2. **Error Handling**: 
   - Don't retry on auth errors (401, 403)
   - Log errors appropriately
   - Show user-friendly error messages

3. **Optimistic Updates**: 
   - Use for better UX on mutations
   - Always have rollback logic

4. **Cache Invalidation**:
   - Invalidate related queries after mutations
   - Use specific query keys when possible
   - Consider partial updates with `setQueryData` for better performance

5. **Loading States**:
   - Use `isLoading` for initial loads
   - Use `isFetching` for background refetches
   - Provide proper loading UI

## File Structure

```
src/
├── lib/
│   └── query-client.ts          # Centralized QueryClient configuration
├── hooks/
│   ├── use-profile.ts           # Profile-related queries and mutations
│   ├── useServices.ts           # Services queries and mutations
│   ├── useReviews.ts            # Reviews queries and mutations
│   └── useOptimisticServices.ts # Optimistic update utilities
├── components/
│   └── ReactQueryDevtools.tsx   # DevTools component
└── App.tsx                      # Main app with QueryClientProvider
```

## Migration Notes

If you need to update the QueryClient configuration:

1. Edit `src/lib/query-client.ts`
2. The changes will automatically apply to all components using the centralized instance
3. Test thoroughly as changes affect all queries/mutations

## Troubleshooting

### Queries not refetching
- Check `staleTime` and `gcTime` settings
- Verify `enabled` condition
- Check if query key changed

### Cache not invalidating
- Verify query keys match exactly
- Check if invalidation is called in `onSuccess`
- Use `queryClient.invalidateQueries()` with proper query key

### Performance issues
- Review `staleTime` - may be too short
- Check for unnecessary refetches
- Consider using `setQueryData` for partial updates instead of full invalidation

