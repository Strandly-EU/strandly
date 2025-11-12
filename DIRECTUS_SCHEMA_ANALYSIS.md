# Directus Schema Analysis: Availability, Services, and Bookings

## 📋 Executive Summary

This document analyzes the current codebase implementation for **availability**, **services**, and **bookings** and compares it with the expected Directus schema. The analysis identifies discrepancies, missing fields, and potential issues.

---

## 1. 🔍 AVAILABILITY SCHEMA ANALYSIS

### Current Implementation Expectations

**Collection**: `stylist_profiles` (primary) or `stylists` (fallback)

**Field**: `availability` (JSON field)

**Expected Structure**:
```typescript
interface StylistAvailability {
  [day: string]: {
    open: string;      // Format: "HH:mm" (e.g., "09:00")
    close: string;     // Format: "HH:mm" (e.g., "17:00")
    closed: boolean;   // true if day is closed
  };
}

// Example:
{
  "monday": { "open": "09:00", "close": "17:00", "closed": false },
  "tuesday": { "open": "09:00", "close": "17:00", "closed": false },
  "wednesday": { "open": "09:00", "close": "17:00", "closed": false },
  "thursday": { "open": "09:00", "close": "17:00", "closed": false },
  "friday": { "open": "09:00", "close": "17:00", "closed": false },
  "saturday": { "open": "10:00", "close": "15:00", "closed": false },
  "sunday": { "open": "", "close": "", "closed": true }
}
```

### Code References

**Files**:
- `src/utils/availability.ts` - Parses and generates time slots
- `src/hooks/useAvailability.ts` - Fetches availability from Directus
- `src/components/booking/BookingModal.tsx` - Uses availability for booking

**Key Functions**:
- `generateTimeSlots()` - Generates available time slots based on availability
- `checkDayAvailability()` - Validates if a day is available
- `useAvailability()` - React hook that fetches and processes availability

### Issues Identified

1. **Collection Name Ambiguity**:
   - Code tries both `stylists` and `stylist_profiles` collections
   - This suggests uncertainty about which collection actually exists
   - **Recommendation**: Verify which collection contains the `availability` field

2. **Data Type Handling**:
   - Code handles both string (JSON) and object formats
   - This suggests the field might be stored as JSON string or JSON object
   - **Recommendation**: Standardize on JSON field type in Directus

3. **Missing Validation**:
   - No validation for time format (HH:mm)
   - No validation for day names (case-sensitive: lowercase)
   - **Recommendation**: Add validation in Directus schema

### Directus Schema Requirements

```json
{
  "collection": "stylist_profiles",
  "field": "availability",
  "type": "json",
  "meta": {
    "interface": "input-code",
    "options": {
      "language": "json"
    },
    "note": "Weekly availability schedule. Format: { day: { open: 'HH:mm', close: 'HH:mm', closed: boolean } }"
  },
  "schema": {
    "is_nullable": true
  }
}
```

---

## 2. 🛍️ SERVICES SCHEMA ANALYSIS

### Current Implementation Expectations

**Collection**: `services` (primary) or `stylist_profiles_services` (junction table)

**Expected Fields** (from code analysis):

```typescript
interface Service {
  id: number | string;
  name: string;
  description: string;
  price: number | string;        // Can be number or string (decimal)
  currency: string;              // Default: "EUR"
  duration_minutes: number | null;
  price_is_from: boolean;
  requires_confirmation: boolean;
  buffer_time_after?: number | null;
  display_order?: number | null;
  is_active: boolean;
  cover?: string | null;         // Image URL or file ID
  service_category?: string;
  tags?: string[];
  date_created?: string;
  date_updated?: string;
}
```

### Code References

**Files**:
- `src/lib/simple-directus-api.ts` - `SimpleService` interface
- `src/types/stylist.ts` - `Service` interface
- `src/components/booking/BookingModal.tsx` - Service selection
- `src/lib/serviceLinkingManager.ts` - Service-stylist linking

**Key Collections Used**:
1. `services` - Main services collection
2. `stylist_profiles_services` - Junction table linking services to stylists
3. `stylist_profiles` - Contains services relationship

### Issues Identified

1. **Price Type Inconsistency**:
   - Some interfaces use `number`, others use `string`
   - `SimpleService` uses `price: string` (decimal)
   - `Service` (in types) uses `price: number`
   - **Recommendation**: Use `decimal` type in Directus, handle as number in code

2. **Service-Stylist Relationship**:
   - Uses junction table `stylist_profiles_services`
   - Fields: `stylist_profiles_id`, `services_id`
   - **Recommendation**: Verify relationship is properly configured

3. **Missing Fields in Some Interfaces**:
   - Not all interfaces include all fields
   - `duration` vs `duration_minutes` inconsistency
   - **Recommendation**: Standardize field names

### Directus Schema Requirements

**Main Services Collection**:
```json
{
  "collection": "services",
  "fields": [
    {
      "field": "id",
      "type": "integer",
      "meta": { "interface": "input", "hidden": true }
    },
    {
      "field": "name",
      "type": "string",
      "meta": { "interface": "input", "required": true, "width": "half" }
    },
    {
      "field": "description",
      "type": "text",
      "meta": { "interface": "input-rich-text-html", "width": "full" }
    },
    {
      "field": "price",
      "type": "decimal",
      "meta": { 
        "interface": "input",
        "required": true,
        "width": "half",
        "note": "Price in EUR"
      },
      "schema": {
        "numeric_precision": 10,
        "numeric_scale": 2
      }
    },
    {
      "field": "currency",
      "type": "string",
      "meta": { 
        "interface": "select-dropdown",
        "width": "half",
        "options": { "choices": [{ "text": "EUR", "value": "EUR" }] }
      },
      "schema": { "default_value": "EUR", "max_length": 3 }
    },
    {
      "field": "duration_minutes",
      "type": "integer",
      "meta": { 
        "interface": "input",
        "width": "half",
        "note": "Service duration in minutes"
      }
    },
    {
      "field": "price_is_from",
      "type": "boolean",
      "meta": { "interface": "boolean", "width": "half" },
      "schema": { "default_value": false }
    },
    {
      "field": "requires_confirmation",
      "type": "boolean",
      "meta": { "interface": "boolean", "width": "half" },
      "schema": { "default_value": false }
    },
    {
      "field": "buffer_time_after",
      "type": "integer",
      "meta": { 
        "interface": "input",
        "width": "half",
        "note": "Buffer time in minutes after service"
      },
      "schema": { "is_nullable": true }
    },
    {
      "field": "display_order",
      "type": "integer",
      "meta": { "interface": "input", "width": "half" },
      "schema": { "is_nullable": true }
    },
    {
      "field": "is_active",
      "type": "boolean",
      "meta": { "interface": "boolean", "width": "half" },
      "schema": { "default_value": true }
    },
    {
      "field": "cover",
      "type": "uuid",
      "meta": { 
        "interface": "file-image",
        "width": "half",
        "special": ["file"]
      },
      "schema": { "is_nullable": true }
    },
    {
      "field": "service_category",
      "type": "string",
      "meta": { "interface": "input", "width": "half" },
      "schema": { "is_nullable": true, "max_length": 100 }
    },
    {
      "field": "tags",
      "type": "json",
      "meta": { 
        "interface": "tags",
        "width": "half",
        "note": "Array of service tags"
      },
      "schema": { "is_nullable": true }
    }
  ]
}
```

**Junction Table**:
```json
{
  "collection": "stylist_profiles_services",
  "fields": [
    {
      "field": "id",
      "type": "integer",
      "meta": { "interface": "input", "hidden": true }
    },
    {
      "field": "stylist_profiles_id",
      "type": "integer",
      "meta": {
        "interface": "select-dropdown-m2o",
        "special": ["m2o"],
        "required": true
      },
      "schema": {
        "foreign_key_table": "stylist_profiles",
        "foreign_key_column": "id"
      }
    },
    {
      "field": "services_id",
      "type": "integer",
      "meta": {
        "interface": "select-dropdown-m2o",
        "special": ["m2o"],
        "required": true
      },
      "schema": {
        "foreign_key_table": "services",
        "foreign_key_column": "id"
      }
    },
    {
      "field": "date_created",
      "type": "timestamp",
      "meta": { "interface": "datetime", "readonly": true }
    }
  ]
}
```

---

## 3. 📅 BOOKINGS SCHEMA ANALYSIS

### Current Implementation Expectations

**Collection**: `bookings` (primary) or `appointments` (fallback)

**Expected Fields** (from code analysis):

```typescript
interface Booking {
  id: number;
  stylist_id: number;                    // M2O to stylist_profiles or stylists
  user_id?: string;                      // Client user ID (Clerk or Directus)
  appointment_date: string;              // Format: "YYYY-MM-DD"
  appointment_time: string;              // Format: "HH:mm"
  end_time?: string;                     // Format: "HH:mm" (calculated)
  services: Array<{                      // JSON array
    id: string;
    name: string;
    price: number;
    duration: number;
    description?: string;
  }>;
  total_amount: number;                   // Decimal
  discount_amount?: number;               // Decimal
  promo_code?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'pending_payment';
  payment_status?: 'pending' | 'paid' | 'refunded' | 'failed';
  payment_method?: string;
  payment_intent_id?: string;
  notes?: string;
  cancellation_reason?: string;
  google_calendar_event_id?: string;
  calendar_integration_status?: 'pending' | 'created' | 'failed';
  created_at: string;
  updated_at: string;
  
  // Stripe fields (from PHASE_3_COMPLETE.md)
  stripe_customer_id?: string;
  payment_method_id?: string;
  amount_paid?: number;
  refund_amount?: number;
  refund_reason?: string;
  refunded_at?: string;
}
```

### Code References

**Files**:
- `src/hooks/useBookings.ts` - Main booking interface and hooks
- `src/lib/booking-api.ts` - Booking creation logic
- `update-bookings-schema.js` - Schema update script
- `PHASE_3_COMPLETE.md` - Payment fields documentation

**Key Functions**:
- `createBookingDirectus()` - Creates booking in Directus
- `useBookings()` - React hook for booking management
- `rescheduleBooking()` - Updates booking date/time
- `cancelBooking()` - Cancels booking and processes refund

### Issues Identified

1. **Collection Name Ambiguity**:
   - Code tries `bookings` first, falls back to `appointments`
   - **Recommendation**: Standardize on `bookings` collection

2. **User ID Mapping**:
   - Code comment: "This might need to be mapped from Clerk user ID to Directus user ID"
   - **Recommendation**: Verify user_id field and mapping logic

3. **Services Field Type**:
   - Stored as JSON array
   - Code handles both array and string formats
   - **Recommendation**: Use JSON field type, always store as array

4. **Missing Required Fields**:
   - `user_id` might be missing in some cases
   - `end_time` is calculated but might not always be set
   - **Recommendation**: Make `end_time` required or auto-calculated

5. **Status Enum Values**:
   - Code uses: `pending`, `confirmed`, `cancelled`, `completed`, `pending_payment`
   - Schema script only defines: `pending`, `confirmed`, `cancelled`, `completed`
   - **Recommendation**: Add `pending_payment` to enum

### Directus Schema Requirements

**Main Bookings Collection**:
```json
{
  "collection": "bookings",
  "fields": [
    {
      "field": "id",
      "type": "integer",
      "meta": { "interface": "input", "hidden": true }
    },
    {
      "field": "stylist_id",
      "type": "integer",
      "meta": {
        "interface": "select-dropdown-m2o",
        "special": ["m2o"],
        "required": true,
        "display": "related-values",
        "display_options": {
          "template": "{{business_name}}"
        }
      },
      "schema": {
        "is_nullable": false,
        "foreign_key_table": "stylist_profiles",
        "foreign_key_column": "id"
      }
    },
    {
      "field": "user_id",
      "type": "uuid",
      "meta": {
        "interface": "select-dropdown-m2o",
        "special": ["m2o"],
        "note": "Client user ID (Clerk or Directus)"
      },
      "schema": {
        "is_nullable": true,
        "foreign_key_table": "directus_users",
        "foreign_key_column": "id"
      }
    },
    {
      "field": "appointment_date",
      "type": "date",
      "meta": {
        "interface": "datetime",
        "display": "date",
        "required": true,
        "width": "half"
      },
      "schema": { "is_nullable": false }
    },
    {
      "field": "appointment_time",
      "type": "time",
      "meta": {
        "interface": "datetime",
        "display": "time",
        "required": true,
        "width": "half"
      },
      "schema": { "is_nullable": false }
    },
    {
      "field": "end_time",
      "type": "time",
      "meta": {
        "interface": "datetime",
        "display": "time",
        "width": "half",
        "note": "Calculated based on service duration"
      },
      "schema": { "is_nullable": true }
    },
    {
      "field": "services",
      "type": "json",
      "meta": {
        "interface": "input-code",
        "options": { "language": "json" },
        "required": true,
        "width": "full",
        "note": "Array of selected services with pricing and duration"
      },
      "schema": { "is_nullable": false }
    },
    {
      "field": "total_amount",
      "type": "decimal",
      "meta": {
        "interface": "input",
        "required": true,
        "width": "half",
        "note": "Total booking amount in EUR"
      },
      "schema": {
        "is_nullable": false,
        "numeric_precision": 10,
        "numeric_scale": 2
      }
    },
    {
      "field": "discount_amount",
      "type": "decimal",
      "meta": {
        "interface": "input",
        "width": "half"
      },
      "schema": {
        "is_nullable": true,
        "numeric_precision": 10,
        "numeric_scale": 2
      }
    },
    {
      "field": "promo_code",
      "type": "string",
      "meta": {
        "interface": "input",
        "width": "half"
      },
      "schema": {
        "is_nullable": true,
        "max_length": 50
      }
    },
    {
      "field": "status",
      "type": "string",
      "meta": {
        "interface": "select-dropdown",
        "display": "labels",
        "required": true,
        "width": "half",
        "display_options": {
          "choices": [
            { "text": "Pending", "value": "pending", "foreground": "#FFFFFF", "background": "#FFA500" },
            { "text": "Pending Payment", "value": "pending_payment", "foreground": "#FFFFFF", "background": "#9C27B0" },
            { "text": "Confirmed", "value": "confirmed", "foreground": "#FFFFFF", "background": "#4CAF50" },
            { "text": "Cancelled", "value": "cancelled", "foreground": "#FFFFFF", "background": "#F44336" },
            { "text": "Completed", "value": "completed", "foreground": "#FFFFFF", "background": "#2196F3" }
          ]
        }
      },
      "schema": {
        "is_nullable": false,
        "default_value": "pending_payment",
        "max_length": 20
      }
    },
    {
      "field": "payment_status",
      "type": "string",
      "meta": {
        "interface": "select-dropdown",
        "display": "labels",
        "width": "half",
        "display_options": {
          "choices": [
            { "text": "Pending", "value": "pending", "foreground": "#FFFFFF", "background": "#FFA500" },
            { "text": "Paid", "value": "paid", "foreground": "#FFFFFF", "background": "#4CAF50" },
            { "text": "Refunded", "value": "refunded", "foreground": "#FFFFFF", "background": "#9C27B0" },
            { "text": "Failed", "value": "failed", "foreground": "#FFFFFF", "background": "#F44336" }
          ]
        }
      },
      "schema": {
        "is_nullable": true,
        "default_value": "pending",
        "max_length": 20
      }
    },
    {
      "field": "payment_method",
      "type": "string",
      "meta": {
        "interface": "select-dropdown",
        "width": "half",
        "display_options": {
          "choices": [
            { "text": "Card", "value": "card" },
            { "text": "SEPA Debit", "value": "sepa_debit" },
            { "text": "iDEAL", "value": "ideal" }
          ]
        }
      },
      "schema": {
        "is_nullable": true,
        "max_length": 20
      }
    },
    {
      "field": "payment_intent_id",
      "type": "string",
      "meta": {
        "interface": "input",
        "width": "half",
        "note": "Stripe Payment Intent ID"
      },
      "schema": {
        "is_nullable": true,
        "max_length": 255
      }
    },
    {
      "field": "notes",
      "type": "text",
      "meta": {
        "interface": "input-multiline",
        "width": "full"
      },
      "schema": { "is_nullable": true }
    },
    {
      "field": "cancellation_reason",
      "type": "text",
      "meta": {
        "interface": "input-multiline",
        "width": "full"
      },
      "schema": { "is_nullable": true }
    },
    {
      "field": "google_calendar_event_id",
      "type": "string",
      "meta": {
        "interface": "input",
        "width": "half",
        "note": "Google Calendar event ID"
      },
      "schema": {
        "is_nullable": true,
        "max_length": 255
      }
    },
    {
      "field": "calendar_integration_status",
      "type": "string",
      "meta": {
        "interface": "select-dropdown",
        "width": "half",
        "display_options": {
          "choices": [
            { "text": "Pending", "value": "pending" },
            { "text": "Created", "value": "created" },
            { "text": "Failed", "value": "failed" }
          ]
        }
      },
      "schema": {
        "is_nullable": true,
        "max_length": 20
      }
    },
    {
      "field": "stripe_customer_id",
      "type": "string",
      "meta": {
        "interface": "input",
        "width": "half",
        "note": "Stripe customer ID"
      },
      "schema": {
        "is_nullable": true,
        "max_length": 255
      }
    },
    {
      "field": "payment_method_id",
      "type": "string",
      "meta": {
        "interface": "input",
        "width": "half",
        "note": "Stripe payment method ID"
      },
      "schema": {
        "is_nullable": true,
        "max_length": 255
      }
    },
    {
      "field": "amount_paid",
      "type": "decimal",
      "meta": {
        "interface": "input",
        "width": "half",
        "note": "Actual amount paid"
      },
      "schema": {
        "is_nullable": true,
        "numeric_precision": 10,
        "numeric_scale": 2
      }
    },
    {
      "field": "refund_amount",
      "type": "decimal",
      "meta": {
        "interface": "input",
        "width": "half",
        "note": "Amount refunded"
      },
      "schema": {
        "is_nullable": true,
        "numeric_precision": 10,
        "numeric_scale": 2
      }
    },
    {
      "field": "refund_reason",
      "type": "text",
      "meta": {
        "interface": "input-multiline",
        "width": "half"
      },
      "schema": { "is_nullable": true }
    },
    {
      "field": "refunded_at",
      "type": "timestamp",
      "meta": {
        "interface": "datetime",
        "width": "half",
        "note": "Refund processing timestamp"
      },
      "schema": { "is_nullable": true }
    }
  ]
}
```

---

## 4. 🔗 RELATIONSHIPS ANALYSIS

### Expected Relationships

1. **Bookings → Stylist Profiles**:
   - Field: `stylist_id` (M2O)
   - Table: `stylist_profiles`
   - **Status**: ✅ Expected

2. **Bookings → Users**:
   - Field: `user_id` (M2O)
   - Table: `directus_users` or `user_profiles`
   - **Status**: ⚠️ Needs verification

3. **Stylist Profiles → Services**:
   - Junction Table: `stylist_profiles_services`
   - Fields: `stylist_profiles_id`, `services_id`
   - **Status**: ✅ Expected

4. **Services → Cover Image**:
   - Field: `cover` (M2O)
   - Table: `directus_files`
   - **Status**: ✅ Expected

---

## 5. ⚠️ CRITICAL ISSUES & RECOMMENDATIONS

### High Priority Issues

1. **Collection Name Confusion**:
   - **Issue**: Code tries both `stylists` and `stylist_profiles`
   - **Impact**: "Stylist not found" errors (IDs: 606, 585, 562, 602)
   - **Action**: Verify which collection exists and contains stylist data
   - **Recommendation**: Standardize on `stylist_profiles` and remove fallback

2. **Availability Field Missing/Incorrect**:
   - **Issue**: Stylists not found when fetching availability
   - **Impact**: Booking modal shows "Stylist not found" error
   - **Action**: Verify `availability` field exists in `stylist_profiles` collection
   - **Recommendation**: Ensure field is JSON type, not text

3. **Services Price Type Inconsistency**:
   - **Issue**: Some code expects `number`, others expect `string`
   - **Impact**: Potential type errors and calculation issues
   - **Action**: Standardize on `decimal` type in Directus, handle as `number` in code
   - **Recommendation**: Update all interfaces to use `number` type

4. **Booking Status Enum Missing Value**:
   - **Issue**: `pending_payment` status not in schema script
   - **Impact**: New bookings might fail validation
   - **Action**: Add `pending_payment` to status enum in Directus
   - **Recommendation**: Update `update-bookings-schema.js` script

### Medium Priority Issues

5. **User ID Mapping**:
   - **Issue**: Clerk user ID to Directus user ID mapping unclear
   - **Impact**: Bookings might not be linked to correct users
   - **Action**: Verify `user_id` field and mapping logic
   - **Recommendation**: Create mapping table or use `user_profiles` collection

6. **End Time Calculation**:
   - **Issue**: `end_time` is optional but should be calculated
   - **Impact**: Availability checking might be inaccurate
   - **Action**: Make `end_time` required or auto-calculated via Directus hook
   - **Recommendation**: Add Directus flow/hook to auto-calculate `end_time`

7. **Services JSON Format**:
   - **Issue**: Code handles both array and string formats
   - **Impact**: Potential parsing errors
   - **Action**: Standardize on JSON array format
   - **Recommendation**: Always store as JSON array, never as string

### Low Priority Issues

8. **Availability Day Name Case Sensitivity**:
   - **Issue**: Code expects lowercase day names (monday, tuesday, etc.)
   - **Impact**: Availability might not work if stored with different casing
   - **Action**: Document expected format
   - **Recommendation**: Add validation in Directus or normalize in code

9. **Service Duration Field Names**:
   - **Issue**: Both `duration` and `duration_minutes` used
   - **Impact**: Confusion in code
   - **Action**: Standardize on `duration_minutes`
   - **Recommendation**: Update all interfaces to use `duration_minutes`

---

## 6. ✅ VERIFICATION CHECKLIST

### Availability
- [ ] Verify `stylist_profiles` collection exists
- [ ] Verify `availability` field exists and is JSON type
- [ ] Verify availability data format matches expected structure
- [ ] Test availability fetching for existing stylists
- [ ] Verify day names are lowercase (monday, tuesday, etc.)

### Services
- [ ] Verify `services` collection exists
- [ ] Verify `stylist_profiles_services` junction table exists
- [ ] Verify all service fields match expected schema
- [ ] Verify `price` field is `decimal` type
- [ ] Verify service-stylist relationships work
- [ ] Test service fetching for stylists

### Bookings
- [ ] Verify `bookings` collection exists (not `appointments`)
- [ ] Verify all booking fields match expected schema
- [ ] Verify `status` enum includes `pending_payment`
- [ ] Verify `stylist_id` relationship to `stylist_profiles`
- [ ] Verify `user_id` field and mapping
- [ ] Verify `services` field is JSON type
- [ ] Test booking creation
- [ ] Test booking fetching
- [ ] Test booking rescheduling
- [ ] Test booking cancellation

---

## 7. 📝 NEXT STEPS

1. **Immediate Actions**:
   - Use Directus Admin UI to verify collection names
   - Check if `stylist_profiles` or `stylists` contains stylist data
   - Verify `availability` field exists and format
   - Verify `bookings` collection exists (not `appointments`)

2. **Schema Updates**:
   - Run `update-bookings-schema.js` script to add missing fields
   - Add `pending_payment` to status enum
   - Ensure all Stripe payment fields are added
   - Verify relationships are properly configured

3. **Code Updates**:
   - Remove fallback to `stylists` collection if `stylist_profiles` is primary
   - Standardize service price handling (always use `number`)
   - Add validation for availability format
   - Fix user ID mapping logic

4. **Testing**:
   - Test availability fetching for known stylist IDs
   - Test service fetching and linking
   - Test booking creation end-to-end
   - Test booking rescheduling and cancellation

---

## 8. 📊 SUMMARY TABLE

| Collection | Field | Expected Type | Current Status | Priority |
|------------|-------|---------------|----------------|----------|
| `stylist_profiles` | `availability` | JSON | ⚠️ Needs verification | HIGH |
| `stylist_profiles` | `id` | Integer | ✅ Expected | - |
| `services` | `price` | Decimal | ⚠️ Type inconsistency | HIGH |
| `services` | `duration_minutes` | Integer | ✅ Expected | - |
| `stylist_profiles_services` | `stylist_profiles_id` | Integer (FK) | ✅ Expected | - |
| `stylist_profiles_services` | `services_id` | Integer (FK) | ✅ Expected | - |
| `bookings` | `stylist_id` | Integer (FK) | ✅ Expected | - |
| `bookings` | `appointment_date` | Date | ✅ Expected | - |
| `bookings` | `appointment_time` | Time | ✅ Expected | - |
| `bookings` | `end_time` | Time | ⚠️ Optional, should be required | MEDIUM |
| `bookings` | `services` | JSON | ⚠️ Format inconsistency | MEDIUM |
| `bookings` | `status` | String (enum) | ⚠️ Missing `pending_payment` | HIGH |
| `bookings` | `payment_status` | String (enum) | ✅ Expected | - |
| `bookings` | `user_id` | UUID (FK) | ⚠️ Mapping unclear | MEDIUM |

---

**Generated**: 2025-11-11
**Last Updated**: 2025-11-11

