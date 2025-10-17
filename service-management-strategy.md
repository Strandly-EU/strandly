# Strandly Service Management Strategy

## Current Issues
- Mixed service types (hair services + gamification badges)
- Poor data quality (missing names, descriptions)
- Broken junction table (NULL foreign keys)
- No service templates or guidance
- Inconsistent pricing structure

## Recommended Solution: 3-Tier Hybrid Approach

### Tier 1: Service Templates (Pre-defined)
**Purpose**: Provide professional, consistent service options
**Target**: Common Afro hair services
**Benefits**: 
- Consistent quality across platform
- Faster stylist onboarding
- Better client search experience
- Professional appearance

**Implementation**:
```typescript
interface ServiceTemplate {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  duration: number;
  category: 'Braids' | 'Twists' | 'Locs' | 'Natural Hair' | 'Protective Styles';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  tags: string[];
  isCustomizable: boolean;
  imageUrl?: string;
}
```

**Example Templates**:
- Box Braids (Small) - €80-120, 4-6 hours
- Senegalese Twists - €60-90, 3-4 hours
- Locs Installation - €100-150, 5-8 hours
- Natural Hair Wash & Style - €40-60, 1-2 hours
- Protective Style Maintenance - €30-50, 1 hour

### Tier 2: Custom Services (Stylist-Created)
**Purpose**: Allow unique, specialized services
**Target**: Experienced stylists with unique offerings
**Benefits**:
- Creative freedom
- Competitive differentiation
- Specialized services

**Implementation**:
```typescript
interface CustomService {
  id: string;
  name: string;
  description: string;
  price: number;
  duration: number;
  category: string;
  isActive: boolean;
  requiresConsultation: boolean;
  tags: string[];
  images?: string[];
  stylistId: number;
}
```

### Tier 3: Service Variations (Template + Customization)
**Purpose**: Guided customization of templates
**Target**: Stylists who want structure but need flexibility
**Benefits**:
- Guided creation process
- Maintains consistency
- Allows personalization

**Implementation**:
```typescript
interface ServiceVariation {
  templateId: string;
  customizations: {
    name?: string;
    price?: number;
    duration?: number;
    description?: string;
    additionalNotes?: string;
  };
  stylistId: number;
}
```

## Database Schema Updates

### 1. Service Templates Table
```sql
CREATE TABLE service_templates (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  base_price DECIMAL(10,2),
  duration_minutes INTEGER,
  category VARCHAR(100),
  difficulty VARCHAR(20),
  tags JSON,
  is_customizable BOOLEAN DEFAULT true,
  image_url VARCHAR(500),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 2. Service Variations Table
```sql
CREATE TABLE service_variations (
  id UUID PRIMARY KEY,
  template_id UUID REFERENCES service_templates(id),
  stylist_profiles_id INTEGER REFERENCES stylist_profiles(id),
  custom_name VARCHAR(255),
  custom_price DECIMAL(10,2),
  custom_duration INTEGER,
  custom_description TEXT,
  additional_notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 3. Update Services Table
```sql
ALTER TABLE services ADD COLUMN service_type VARCHAR(20) DEFAULT 'custom';
ALTER TABLE services ADD COLUMN template_id UUID REFERENCES service_templates(id);
ALTER TABLE services ADD COLUMN variation_id UUID REFERENCES service_variations(id);
```

## User Experience Flow

### For Stylists:
1. **Service Setup Wizard**:
   - Step 1: Choose approach (Template, Custom, or Variation)
   - Step 2: Select template (if applicable)
   - Step 3: Customize details
   - Step 4: Set pricing and availability
   - Step 5: Add photos and descriptions

2. **Service Management Dashboard**:
   - View all services (templates, custom, variations)
   - Edit existing services
   - Toggle active/inactive
   - View performance metrics

### For Clients:
1. **Service Discovery**:
   - Browse by category
   - Filter by price range
   - Search by keywords
   - View stylist specializations

2. **Service Details**:
   - Clear pricing and duration
   - High-quality photos
   - Stylist reviews and ratings
   - Booking availability

## Implementation Phases

### Phase 1: Clean Current Data
- Remove gamification badges from services
- Fix junction table foreign keys
- Categorize existing hair services
- Clean up data quality issues

### Phase 2: Create Service Templates
- Design 20-30 common Afro hair service templates
- Create template management system
- Add template selection UI

### Phase 3: Enhanced Custom Services
- Improve custom service creation form
- Add better validation and guidance
- Implement service photos upload

### Phase 4: Service Variations
- Build variation creation system
- Add template customization UI
- Implement variation management

### Phase 5: Advanced Features
- Service performance analytics
- Dynamic pricing suggestions
- Service recommendation engine
- A/B testing for service descriptions

## Technical Implementation

### Frontend Components
- `ServiceTemplateSelector` - Choose from pre-defined templates
- `CustomServiceForm` - Create completely custom services
- `ServiceVariationForm` - Customize templates
- `ServiceManagementDashboard` - Manage all services
- `ServicePreview` - Preview before publishing

### Backend APIs
- `GET /service-templates` - Fetch available templates
- `POST /service-variations` - Create service variations
- `PUT /services/:id` - Update custom services
- `GET /stylist/:id/services` - Get stylist's services
- `POST /services/:id/activate` - Toggle service status

### Database Migrations
- Create service_templates table
- Create service_variations table
- Update services table schema
- Migrate existing data
- Create proper indexes

## Success Metrics
- Stylist onboarding time reduced by 50%
- Service creation completion rate > 90%
- Client service discovery time reduced by 40%
- Service booking conversion rate increased by 25%
- Data quality score > 95%

## Next Steps
1. Clean existing service data
2. Create service template library
3. Implement template selection UI
4. Add service variation system
5. Enhance custom service creation
6. Add service management dashboard
7. Implement client service discovery
8. Add analytics and optimization


