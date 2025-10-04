# 🏷️ **IMPROVED TABLE NAMING CONVENTION**

## **🎯 Current vs Recommended Names**

### **❌ Current Confusing Names**
- `unified_users` - Too generic
- `stylist_profiles` - Redundant with "profiles"
- `client_profiles` - Redundant with "profiles"

### **✅ Recommended Clear Names**

#### **Core User System**
```sql
-- Main user table (replaces all 4 current user tables)
users                    -- Core user authentication & profile data
```

#### **Role-Specific Business Data**
```sql
-- Stylist business information
stylists                 -- Stylist business profiles & services
stylist_services         -- Services offered by stylists
stylist_portfolio        -- Portfolio images & work samples
stylist_availability     -- Working hours & availability

-- Client information
clients                  -- Client profiles & preferences
client_preferences       -- Service preferences & settings
```

#### **Business Logic Tables**
```sql
-- Booking system
appointments             -- Booking records
appointment_services     -- Services booked in each appointment
appointment_reviews      -- Reviews for completed appointments

-- Business relationships
stylist_specialties      -- Stylist skill areas
service_categories       -- Service type classifications
```

## **🏗️ COMPLETE UNIFIED STRUCTURE**

### **Core Tables**

#### **1. `users` (Main User Table)**
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,                    -- Clerk user ID
  email VARCHAR NOT NULL UNIQUE,
  first_name VARCHAR,
  last_name VARCHAR,
  phone_number VARCHAR,
  avatar UUID,
  user_type VARCHAR NOT NULL,             -- 'stylist' | 'client'
  status VARCHAR DEFAULT 'active',         -- 'active' | 'inactive' | 'suspended'
  bio TEXT,
  location_address VARCHAR,
  location_city VARCHAR,
  location_country VARCHAR,
  location_latitude DECIMAL,
  location_longitude DECIMAL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP,
  is_verified BOOLEAN DEFAULT FALSE,
  metadata JSONB                          -- Flexible data storage
);
```

#### **2. `stylists` (Stylist Business Data)**
```sql
CREATE TABLE stylists (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  business_name VARCHAR,
  business_address VARCHAR,
  business_phone VARCHAR,
  business_email VARCHAR,
  years_experience INTEGER,
  is_featured BOOLEAN DEFAULT FALSE,
  ratings DECIMAL DEFAULT 5.0,
  total_reviews INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### **3. `clients` (Client Data)**
```sql
CREATE TABLE clients (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  preferences JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### **Supporting Tables**

#### **4. `stylist_services` (Services Offered)**
```sql
CREATE TABLE stylist_services (
  id SERIAL PRIMARY KEY,
  stylist_id INTEGER REFERENCES stylists(id),
  service_name VARCHAR NOT NULL,
  description TEXT,
  price DECIMAL NOT NULL,
  duration_minutes INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### **5. `stylist_portfolio` (Work Samples)**
```sql
CREATE TABLE stylist_portfolio (
  id SERIAL PRIMARY KEY,
  stylist_id INTEGER REFERENCES stylists(id),
  image_url VARCHAR NOT NULL,
  title VARCHAR,
  description TEXT,
  service_type VARCHAR,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### **6. `stylist_availability` (Working Hours)**
```sql
CREATE TABLE stylist_availability (
  id SERIAL PRIMARY KEY,
  stylist_id INTEGER REFERENCES stylists(id),
  day_of_week INTEGER,                    -- 0=Sunday, 1=Monday, etc.
  start_time TIME,
  end_time TIME,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### **7. `appointments` (Booking System)**
```sql
CREATE TABLE appointments (
  id SERIAL PRIMARY KEY,
  stylist_id INTEGER REFERENCES stylists(id),
  client_id INTEGER REFERENCES clients(id),
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status VARCHAR DEFAULT 'scheduled',      -- 'scheduled' | 'completed' | 'cancelled'
  total_price DECIMAL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### **8. `appointment_services` (Services in Appointments)**
```sql
CREATE TABLE appointment_services (
  id SERIAL PRIMARY KEY,
  appointment_id INTEGER REFERENCES appointments(id),
  service_id INTEGER REFERENCES stylist_services(id),
  price DECIMAL NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### **9. `appointment_reviews` (Reviews & Ratings)**
```sql
CREATE TABLE appointment_reviews (
  id SERIAL PRIMARY KEY,
  appointment_id INTEGER REFERENCES appointments(id),
  client_id INTEGER REFERENCES clients(id),
  stylist_id INTEGER REFERENCES stylists(id),
  rating INTEGER NOT NULL,                -- 1-5 stars
  comment TEXT,
  is_public BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## **🎯 NAMING CONVENTION BENEFITS**

### **1. Clear Purpose**
- `users` - Core user data
- `stylists` - Stylist business information
- `clients` - Client information
- `appointments` - Booking system

### **2. Consistent Patterns**
- **Singular names** for main entities
- **Descriptive prefixes** for related tables
- **Clear relationships** through naming

### **3. Database Best Practices**
- **Lowercase with underscores**
- **Descriptive and concise**
- **Easy to understand**

### **4. Scalability**
- **Easy to add new tables**
- **Clear naming patterns**
- **Consistent structure**

## **🔄 MIGRATION MAPPING**

| Current Table | New Table | Purpose |
|---------------|-----------|---------|
| `directus_users` | `users` | Core user data |
| `stylists` | `stylists` | Stylist business data |
| `profiles` | `users` | Merged into users |
| `users` | `users` | Merged into users |
| `clients` | `clients` | Client data |

## **📊 RELATIONSHIP DIAGRAM**

```mermaid
graph TB
    subgraph "🎯 IMPROVED TABLE STRUCTURE"
        U[users<br/>🔑 Core user data<br/>📧 Authentication<br/>📍 Location]
        
        S[stylists<br/>🔑 Business data<br/>💼 Services<br/>⭐ Ratings]
        
        C[clients<br/>🔑 Client data<br/>❤️ Preferences]
        
        SS[stylist_services<br/>🔑 Service catalog<br/>💰 Pricing]
        
        SP[stylist_portfolio<br/>🔑 Work samples<br/>📸 Images]
        
        SA[stylist_availability<br/>🔑 Working hours<br/>⏰ Schedule]
        
        A[appointments<br/>🔑 Bookings<br/>📅 Scheduling]
        
        AS[appointment_services<br/>🔑 Service details<br/>💳 Pricing]
        
        AR[appointment_reviews<br/>🔑 Reviews<br/>⭐ Ratings]
    end
    
    U -->|1:1| S
    U -->|1:1| C
    S -->|1:many| SS
    S -->|1:many| SP
    S -->|1:many| SA
    S -->|1:many| A
    C -->|1:many| A
    A -->|1:many| AS
    A -->|1:1| AR
    
    classDef core fill:#e8f5e8,stroke:#4caf50,stroke-width:3px
    classDef business fill:#e3f2fd,stroke:#2196f3,stroke-width:2px
    classDef support fill:#f1f8e9,stroke:#8bc34a,stroke-width:2px
    
    class U core
    class S,C business
    class SS,SP,SA,A,AS,AR support
```

## **✅ FINAL RECOMMENDATION**

**Use the improved naming convention** for a clean, maintainable, and scalable database structure that clearly communicates the purpose of each table.

---

**Key Benefits:**
- ✅ **Clear purpose** for each table
- ✅ **Consistent naming** patterns
- ✅ **Easy to understand** relationships
- ✅ **Scalable** structure
- ✅ **Database best practices**
