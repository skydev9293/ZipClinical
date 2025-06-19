# Organization-Based Prompt Management Implementation

## Overview
This implementation adds organization-based management to the AI Medical Generation platform, allowing admins to assign prompts to specific organizations (departments, offices, etc.) and users to see only prompts relevant to their organization.

## Key Features
- **Organization Management**: Create and manage departments, offices, and organizational units
- **Prompt Organization Assignment**: Assign prompts to specific organizations or make them global
- **User Organization Assignment**: Assign users to organizations
- **Filtered Prompt Access**: Users see only prompts assigned to their organization or global prompts

## Database Schema Changes

### New Models Added

#### Organization Model
```typescript
model Organization {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  name        String
  description String?
  type        OrganizationType @default(DEPARTMENT)
  
  // Hierarchy support
  parentId    String?  @db.ObjectId
  parent      Organization? @relation("OrganizationHierarchy", fields: [parentId], references: [id])
  children    Organization[] @relation("OrganizationHierarchy")
  
  isActive    Boolean  @default(true)
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  // Relations
  users       User[]
  promptOrganizations PromptOrganization[]
}
```

#### PromptOrganization Model (Junction Table)
```typescript
model PromptOrganization {
  id             String   @id @default(auto()) @map("_id") @db.ObjectId
  
  promptId       String   @db.ObjectId
  prompt         Prompt   @relation(fields: [promptId], references: [id], onDelete: Cascade)
  
  organizationId String   @db.ObjectId
  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  
  createdAt      DateTime @default(now())
  
  @@unique([promptId, organizationId])
}
```

#### Organization Types Enum
```typescript
enum OrganizationType {
  DEPARTMENT
  OFFICE
  ORGANIZATION
  DIVISION
}
```

### Updated Models

#### User Model
- Added `organizationId` field to assign users to organizations
- Added `organization` relation

#### Prompt Model  
- Added `isGlobal` field for prompts available to all organizations
- Added `promptOrganizations` relation for many-to-many relationship with organizations

## Backend Implementation

### New Controllers

#### OrganizationController (`backend/controllers/organizationController.ts`)
- `getAllOrganizations()` - Get all organizations with user/prompt counts
- `getOrganizationById()` - Get organization details with users and prompts
- `createOrganization()` - Create new organization
- `updateOrganization()` - Update organization details
- `deleteOrganization()` - Delete organization (with safety checks)
- `toggleOrganizationStatus()` - Activate/deactivate organization
- `getOrganizationTypes()` - Get available organization types
- `getOrganizationStats()` - Get organization statistics
- `assignUsersToOrganization()` - Assign users to organization

### Updated Controllers

#### PromptController (`backend/controllers/promptController.ts`)
- Enhanced `getAllPrompts()` to include organization assignments
- Added `getPromptsForUser()` to filter prompts by user's organization
- Updated `createPrompt()` to support organization assignment
- Updated `updatePrompt()` to manage organization assignments
- Added `assignPromptToOrganizations()` for bulk assignment
- Updated `duplicatePrompt()` to copy organization assignments

#### OpenAI Controller (`backend/controllers/openaiController.ts`)
- Updated `getPromptsTree()` to filter by user's organization
- Updated `getPromptById()` to check organization access
- Updated `generateReport()` to verify organization access

### New Routes

#### OrganizationRoutes (`backend/routes/organizationRoutes.ts`)
```typescript
GET    /organizations          - Get all organizations
GET    /organizations/stats    - Get organization statistics  
GET    /organizations/types    - Get organization types
GET    /organizations/:id      - Get organization by ID
POST   /organizations          - Create organization (admin)
PUT    /organizations          - Update organization (admin)
PUT    /organizations/toggle-status - Toggle status (admin)
PUT    /organizations/assign-users  - Assign users (admin)
DELETE /organizations/:id      - Delete organization (admin)
```

### Updated Routes

#### PromptRoutes (`backend/routes/promptRoutes.ts`)
- Added `GET /prompts/user` - Get prompts for authenticated user
- Added `PUT /prompts/assign-organizations` - Assign prompt to organizations

## Frontend Implementation

### New Components

#### Organizations Page (`admin-portal/src/pages/Organizations.tsx`)
- Complete CRUD interface for organization management
- Organization hierarchy display
- User assignment functionality
- Statistics and filtering
- Modal forms for create/edit/view operations

### Updated Components

#### Admin Portal Navigation (`admin-portal/src/components/Layout.tsx`)
- Added Organizations menu item

#### Admin Portal App (`admin-portal/src/App.tsx`)
- Added Organizations route

#### Prompts Page (`admin-portal/src/pages/Prompts.tsx`)
- Updated interfaces to include organization assignments
- Enhanced forms to support organization assignment (ready for implementation)

### Frontend Services

#### Updated OpenAI Service (`frontend/src/lib/api/services/openai.service.ts`)
- Service already uses organization-filtered endpoints
- No changes needed as it uses the updated backend endpoints

## Database Migration

The database schema has been updated with:
```bash
npx prisma db push
npx prisma generate
```

This created:
- `organizations` collection
- `prompt_organizations` collection with unique index
- Updated existing collections with new fields

## API Access Control

### Organization-Based Filtering
- **Global Prompts**: Available to all users regardless of organization
- **Organization-Specific Prompts**: Available only to users in assigned organizations
- **Unassigned Users**: Can only access global prompts

### Admin Controls
- All organization management endpoints require admin role
- Organization assignment endpoints require admin role
- Regular users can only view their assigned prompts

## Usage Examples

### Creating an Organization
```bash
POST /api/v1/organizations
{
  "name": "Cardiology Department",
  "description": "Heart and vascular care specialists",
  "type": "DEPARTMENT",
  "isActive": true
}
```

### Assigning Prompt to Organizations
```bash
PUT /api/v1/prompts/assign-organizations
{
  "promptId": "prompt123",
  "organizationIds": ["org1", "org2"]
}
```

### User Accessing Prompts
```bash
GET /api/v1/prompts/user
# Returns only prompts assigned to user's organization + global prompts
```

## Security Considerations

1. **Organization Access Control**: Users can only access prompts assigned to their organization
2. **Admin Role Protection**: All management operations require admin role
3. **Data Validation**: Organization hierarchy prevents circular references
4. **Safe Deletion**: Organizations with users or children cannot be deleted

## Future Enhancements

1. **Bulk Operations**: Bulk user assignment to organizations
2. **Organization Templates**: Pre-defined organization structures
3. **Advanced Permissions**: Role-based permissions within organizations
4. **Audit Logging**: Track organization and prompt assignment changes
5. **Organization Analytics**: Usage statistics by organization

## Testing

To test the implementation:

1. **Create Organizations**: Use admin portal to create departments/offices
2. **Assign Users**: Assign users to organizations
3. **Assign Prompts**: Assign prompts to specific organizations or mark as global
4. **Test Access**: Login as different users to verify prompt filtering
5. **Test Hierarchy**: Create parent-child organization relationships

## Configuration

No additional environment variables are required. The system uses existing database and authentication configurations.

## Deployment Notes

1. Run database migration: `npx prisma db push`
2. Regenerate Prisma client: `npx prisma generate`
3. Restart backend services
4. Deploy updated admin portal
5. Verify organization endpoints are accessible

This implementation provides a complete organization-based prompt management system that scales from small clinics to large healthcare organizations. 