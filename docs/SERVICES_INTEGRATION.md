# Services Integration Documentation

## Overview

This document explains how stylist services are managed and displayed throughout the Strandly platform, ensuring that services added in the stylist dashboard are properly visible to clients.

## Architecture

### 1. Data Flow

```
Stylist Dashboard → Directus Database → Client Views
     ↓                    ↓                ↓
ServiceManagement → stylist_profiles → StylistCard
     ↓                    ↓                ↓
useServices Hook → services table → StylistProfile
```

### 2. Key Components

#### Backend (Directus)
- **`stylist_profiles`** table: Contains stylist information
- **`services`** table: Contains service definitions
- **`stylist_profiles_services`** junction table: Links stylists to their services

#### Frontend Components
- **`ServiceManagement`**: Dashboard component for managing services
- **`StylistCard`**: Displays services in search results
- **`StylistProfile`**: Shows detailed service information
- **`UnifiedStylistGrid`**: Fetches and displays stylist data with services

## Implementation Details

### 1. Service Management in Dashboard

**File**: `src/components/dashboard/ServiceManagement.tsx`

- Uses `useServices` hook to manage service CRUD operations
- Provides UI for adding, editing, deleting, and toggling services
- Automatically refreshes data after operations

### 2. Data Fetching

**Files**: 
- `src/lib/simple-directus-api.ts`
- `src/hooks/useServices.ts`

#### Updated Functions:
- `getStylists()`: Now includes services in the query
- `searchStylists()`: Includes services for search results
- `getStylistById()`: Includes services for individual stylist profiles

#### Query Fields:
```javascript
fields: ['*', 'user_id.*', 'portfolio.*', 'portfolio.directus_files_id.*', 'services.services_id.*']
```

### 3. Service Display

**File**: `src/components/ui/stylist-card.tsx`

The `StylistCard` component displays services as badges:
```typescript
{(stylist.services && stylist.services.length > 0) || (stylist.specialties && stylist.specialties.length > 0) ? (
  <div className="space-y-2">
    <div className="flex flex-wrap gap-2">
      {(stylist.specialties || stylist.services || []).slice(0, 4).map((item, index) => (
        <Badge key={index} variant="outline">
          {typeof item === 'string' ? item : item.name}
        </Badge>
      ))}
    </div>
  </div>
) : null}
```

### 4. Data Synchronization

**File**: `src/hooks/useServices.ts`

The `useServices` hook ensures data consistency by:
- Invalidating relevant queries after service operations
- Using optimistic updates for better UX
- Refreshing stylist data when services change

#### Query Invalidation:
```typescript
queryClient.invalidateQueries({ queryKey: ['stylistServices', stylistId] });
queryClient.invalidateQueries({ queryKey: ['stylistData'] });
queryClient.invalidateQueries({ queryKey: ['stylists'] });
```

## Usage Examples

### 1. Adding a Service

```typescript
const { addService } = useServices(stylistId);

await addService({
  name: 'Hair Cut & Style',
  description: 'Professional haircut and styling',
  price: 50,
  duration: 60,
  is_active: true,
  requires_confirmation: false
});
```

### 2. Displaying Services in Cards

```typescript
// Services are automatically included when fetching stylists
const { data: stylists } = useQuery({
  queryKey: ['stylists'],
  queryFn: simpleDirectusApi.getStylists
});

// Services are mapped in UnifiedStylistGrid
const mapStylistToCardProps = (stylistData) => ({
  // ... other properties
  services: stylistData.stylist.services || []
});
```

## Testing the Integration

### 1. Add Services in Dashboard
1. Navigate to Stylist Dashboard
2. Go to "Services" tab
3. Click "Add Service"
4. Fill in service details
5. Save the service

### 2. Verify in Client Views
1. Navigate to Search page
2. Check that services appear as badges on stylist cards
3. Click on a stylist to view their profile
4. Verify services are displayed in the services section

### 3. Test Real-time Updates
1. Add a service in the dashboard
2. Switch to search page (without refresh)
3. Verify the new service appears immediately
4. Edit or delete a service
5. Verify changes are reflected in client views

## Troubleshooting

### Common Issues

1. **Services not appearing in client views**
   - Check if `services.services_id.*` is included in the query fields
   - Verify the junction table relationship is properly configured
   - Check browser console for API errors

2. **Services not updating after changes**
   - Ensure query invalidation is working
   - Check if `refetch` is being called after service operations
   - Verify the `onUpdate` callback in `ServiceManagement`

3. **Performance issues**
   - Services are fetched with stylist data, so large service lists may impact performance
   - Consider pagination for services if needed
   - Use React Query's caching to minimize API calls

### Debug Steps

1. Check browser console for API calls and responses
2. Verify Directus database relationships
3. Test service CRUD operations individually
4. Check React Query DevTools for cache state
5. Verify component props are being passed correctly

## Future Enhancements

1. **Service Categories**: Group services by type (hair, makeup, etc.)
2. **Service Images**: Add images to services
3. **Service Availability**: Time-based availability for services
4. **Service Packages**: Bundle multiple services together
5. **Service Reviews**: Allow clients to review specific services
