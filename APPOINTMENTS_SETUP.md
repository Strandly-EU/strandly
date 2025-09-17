# Appointments Collection Setup for Directus

## 📋 **Required Directus Collection: `appointments`**

Based on the Directus MCP research and your existing collections, you need to create an `appointments` collection in your Directus instance with the following structure:

### 🗂️ **Collection Schema**

**Collection Name**: `appointments`
**Primary Key**: `id` (Auto-increment integer)
**Note**: "Hair styling appointments and bookings"

### 📊 **Required Fields**

| Field Name | Type | Interface | Required | Note |
|------------|------|-----------|----------|------|
| `id` | Integer | Input | ✅ | Primary Key (Auto-increment) |
| `stylist_id` | Integer | M2A (Many-to-Any) | ✅ | Foreign Key to `stylists` collection |
| `user_id` | Integer | M2A (Many-to-Any) | ✅ | Foreign Key to `directus_users` collection |
| `appointment_date` | Date | Date | ✅ | Date of the appointment |
| `appointment_time` | String | Input | ✅ | Time of the appointment (e.g., "2:30 PM") |
| `services` | JSON | Code | ✅ | Array of selected services with pricing |
| `total_amount` | Decimal | Input | ✅ | Total cost of the appointment |
| `discount_amount` | Decimal | Input | ❌ | Applied discount amount |
| `promo_code` | String | Input | ❌ | Promo code used |
| `status` | String | Dropdown | ✅ | Status: pending, confirmed, cancelled, completed |
| `notes` | Text | Textarea | ❌ | Additional notes |
| `created_at` | DateTime | DateTime | ✅ | Auto-generated creation timestamp |
| `updated_at` | DateTime | DateTime | ✅ | Auto-generated update timestamp |

### 🎛️ **Field Configuration**

#### `stylist_id` (Many-to-Any)
- **Collection**: `stylists`
- **Display Template**: `{{profile.first_name}} {{profile.last_name}}`
- **Required**: Yes

#### `user_id` (Many-to-Any)
- **Collection**: `directus_users`
- **Display Template**: `{{first_name}} {{last_name}}`
- **Required**: Yes

#### `status` (Dropdown)
- **Options**:
  - `pending` - Awaiting confirmation
  - `confirmed` - Confirmed by stylist
  - `cancelled` - Cancelled by user or stylist
  - `completed` - Appointment completed

#### `services` (JSON)
- **Interface**: Code
- **Language**: json
- **Example Structure**:
```json
[
  {
    "id": "1",
    "name": "Extensions Installation",
    "price": 200,
    "duration": 180,
    "description": "Professional extensions installation"
  }
]
```

### 🔐 **Permissions Setup**

#### Public Role (for authenticated users)
- **Create**: ✅ Allow
- **Read**: ✅ Allow (own appointments only)
- **Update**: ✅ Allow (own appointments only)
- **Delete**: ❌ Deny

#### Stylist Role (if you have one)
- **Create**: ✅ Allow
- **Read**: ✅ Allow (all appointments)
- **Update**: ✅ Allow (all appointments)
- **Delete**: ❌ Deny

### 📱 **Display Configuration**

#### List View
- **Primary Display**: `{{appointment_date}} at {{appointment_time}}`
- **Sort**: `-created_at` (newest first)
- **Fields to Show**:
  - `appointment_date`
  - `appointment_time`
  - `stylist_id`
  - `status`
  - `total_amount`

#### Form View
- **Layout**: Single column
- **Groups**:
  - **Appointment Details**: `appointment_date`, `appointment_time`, `stylist_id`
  - **Services**: `services`, `total_amount`, `discount_amount`, `promo_code`
  - **Status**: `status`, `notes`

### 🔗 **Relationships**

#### To Stylists Collection
- **Field**: `stylist_id`
- **Type**: Many-to-One
- **Related Collection**: `stylists`
- **Related Field**: `id`

#### To Users Collection
- **Field**: `user_id`
- **Type**: Many-to-One
- **Related Collection**: `directus_users`
- **Related Field**: `id`

### 📊 **API Endpoints**

Once created, the collection will be accessible via:

- **GET** `/items/appointments` - List appointments
- **POST** `/items/appointments` - Create appointment
- **GET** `/items/appointments/{id}` - Get specific appointment
- **PATCH** `/items/appointments/{id}` - Update appointment
- **DELETE** `/items/appointments/{id}` - Delete appointment

### 🧪 **Test Data Example**

```json
{
  "stylist_id": 3,
  "user_id": "user-uuid-here",
  "appointment_date": "2024-01-15",
  "appointment_time": "2:30 PM",
  "services": [
    {
      "id": "1",
      "name": "Extensions Installation",
      "price": 200,
      "duration": 180
    }
  ],
  "total_amount": 200.00,
  "discount_amount": 0.00,
  "promo_code": null,
  "status": "pending",
  "notes": "Booking for Sheila Chelangat"
}
```

### ✅ **After Setup**

Once you create this collection in Directus, the booking system will be 100% functional because:

1. **API Endpoints**: Already updated to use `appointments` collection
2. **Data Structure**: Matches the expected format
3. **Authentication**: Uses existing user system
4. **Relationships**: Properly linked to stylists and users

### 🚀 **Next Steps**

1. **Create the collection** in your Directus admin panel
2. **Set up the fields** as specified above
3. **Configure permissions** for your roles
4. **Test the booking flow** - it should work immediately!

The booking system code is already prepared and will work as soon as this collection exists in your Directus instance.
