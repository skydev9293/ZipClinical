# Organization Owner Account Management Features

This document describes the Organization Account Management features specifically designed for organization owners in the ZipClinical platform.

## Overview

Organization owners now have access to comprehensive organization management features through a dedicated sidebar-based interface accessible from the profile avatar dropdown. The system provides:

1. **Member Management** - Manage organization members and their roles
2. **Subscription Management** - Placeholder for future subscription features  
3. **Task Management** - Placeholder for future task management features

## Role Hierarchy

The system supports three roles for organization members:

### 1. Owner
- **Full organization control**: Complete access to all organization features
- **Member management**: Can view, edit roles, and remove organization members
- **Organization settings**: Can update organization name and description
- **Access to management interface**: Can access the Organization Management page

### 2. Admin  
- **Administrative access**: Advanced permissions for organizational operations
- **Limited member access**: Can view member information but cannot modify roles
- **Content management**: Can manage organizational content and settings

### 3. User
- **Basic access**: Standard user permissions within the organization
- **View-only**: Can view organizational information but cannot make changes
- **Personal data**: Can manage their own profile and work

## Features Implementation

### Backend Implementation

#### New API Endpoints (Organization Owner Only)

```
GET    /api/organizations/my/members       - Get organization members
PUT    /api/organizations/my/members/role  - Update member role
DELETE /api/organizations/my/members/:id   - Remove member from organization
GET    /api/organizations/my/roles         - Get available roles
PUT    /api/organizations/my/profile       - Update organization profile
```

#### Enhanced Organization Controller

```typescript
// New functions added to organizationController.ts
- getOrganizationMembers()         - List all organization members with roles
- updateOrganizationMemberRole()   - Change a member's role
- removeOrganizationMember()       - Remove member from organization
- getOrganizationRoles()           - List available roles (owner, admin, user)
- updateOrganizationProfile()      - Update organization name and description
```

#### Security & Permissions

- All new endpoints require `authorize('owner')` middleware
- Protection against self-modification (owners can't change their own role)
- Last owner protection (can't remove the last owner)
- Proper role validation and organization membership verification

### Frontend Implementation

#### Main Application: Organization Management Page

**Location**: `/frontend/src/app/organization-management/page.tsx`

**Features**:
- Sidebar navigation with three main sections
- Real-time data updates and member management
- Modern, responsive design matching the existing application style
- Search and filtering capabilities for members

#### Navigation Integration

- Added "Organization Management" link in ChatHeader profile dropdown
- Only visible to users with 'owner' role
- Integrated with existing dashboard styling and components

#### Three Main Sections:

**1. Member Management (Fully Implemented)**
- View all organization members in a comprehensive table
- Search members by name, email, or role
- Filter members by role type (owner, admin, user)
- Edit member roles with modal interface
- Remove members from the organization
- Visual role indicators with color coding (purple for owner, blue for admin, gray for user)

**2. Subscription Management (Placeholder)**
- Clean placeholder interface with subscription icon
- "Coming soon" messaging
- Ready for future subscription feature integration

**3. Task Management (Placeholder)**
- Clean placeholder interface with task management icon
- "Coming soon" messaging
- Ready for future task management feature integration

### UI/UX Design

#### Sidebar Navigation
- Fixed sidebar with organization branding
- Clean, modern icons for each section
- Active state highlighting with blue accent
- Responsive design that works on all screen sizes

#### Member Management Interface
- Professional table layout with member avatars
- Role badges with appropriate color coding
- Search and filter functionality
- Modal-based editing for better UX
- Confirmation dialogs for destructive actions

#### Design Consistency
- Matches existing ZipClinical design language
- Uses consistent color scheme (blue/purple gradients)
- Responsive grid layouts
- Professional typography and spacing

## Database Schema

The implementation uses existing database models with enhanced relationships:

```prisma
model User {
  organizationId String?       @db.ObjectId
  organization   Organization? @relation(fields: [organizationId], references: [id])
  roleId         String        @db.ObjectId
  role           Role          @relation(fields: [roleId], references: [id])
  // ... other fields
}

model Organization {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  name        String
  description String?
  isActive    Boolean  @default(true)
  users       User[]
  // ... other fields
}

model Role {
  name        String @unique  // 'owner', 'admin', 'user'
  displayName String
  description String?
  permissions Json
  users       User[]
  // ... other fields
}
```

## Setup and Usage

### 1. Database Seeding

The existing seed script creates the necessary roles:

```bash
cd backend
npm run seed
```

This creates:
- Three system roles (owner, admin, user) with proper permissions
- Sample organizations and users
- Test accounts for each role type

### 2. Running the Application

**Backend**:
```bash
cd backend
npm install
npm run dev
```

**Frontend**:
```bash
cd frontend
npm install
npm run dev
```

### 3. Accessing Organization Management

1. Log in as an organization owner
2. Click on the profile avatar in the top-right corner
3. Select "Organization Management" from the dropdown
4. Use the sidebar to navigate between sections

## Security Considerations

### 1. Role-Based Access Control
- Only organization owners can access management features
- API endpoint protection with `authorize('owner')` middleware
- Frontend navigation conditional based on user role

### 2. Data Validation
- Proper validation for role assignments
- Prevention of self-modification by owners
- Business logic protection for last owner scenarios

### 3. Member Management Security
- Cannot remove the last owner from an organization
- Cannot modify own role as an owner
- Proper email conflict prevention when removing users
- Organization membership verification for all operations

### 4. UI Security
- Conditional rendering based on user permissions
- Proper error handling and user feedback
- Secure API token handling in frontend requests

## API Usage Examples

### Get Organization Members
```bash
GET /api/organizations/my/members
Authorization: Bearer <owner-jwt-token>

Response:
{
  "success": true,
  "data": {
    "members": [
      {
        "id": "...",
        "firstName": "John",
        "lastName": "Doe", 
        "email": "john@organization.com",
        "role": {
          "id": "...",
          "name": "admin",
          "displayName": "Administrator"
        }
      }
    ]
  }
}
```

### Update Member Role
```bash
PUT /api/organizations/my/members/role
Authorization: Bearer <owner-jwt-token>
Content-Type: application/json

{
  "memberId": "USER_ID",
  "roleId": "ROLE_ID"
}
```

### Update Organization Profile
```bash
PUT /api/organizations/my/profile
Authorization: Bearer <owner-jwt-token>
Content-Type: application/json

{
  "name": "Updated Organization Name",
  "description": "Updated description"
}
```

## Testing

### Manual Testing Steps

1. **Login as Organization Owner**
   - Use an account with 'owner' role
   - Verify "Organization Management" appears in profile dropdown

2. **Test Member Management**
   - View all members in the table
   - Search and filter functionality
   - Edit a member's role
   - Try to remove a member (confirm protection for last owner)

3. **Test Organization Settings**
   - Update organization name and description
   - Verify changes are saved and displayed

4. **Test Access Control**
   - Login as admin or user
   - Verify "Organization Management" does not appear in dropdown
   - Try direct URL access (should be blocked or show empty data)

## Future Enhancements

1. **Subscription Management**: 
   - Billing integration
   - Plan management and upgrades
   - Usage analytics and limits

2. **Task Management**:
   - Project creation and assignment
   - Task tracking and deadlines
   - Team collaboration features

3. **Advanced Member Management**:
   - Bulk operations for role assignments
   - Email invitation system for new members
   - Member activity tracking and analytics

4. **Organization Analytics**:
   - Usage statistics and reporting
   - Member activity dashboards
   - Performance metrics

5. **Enhanced Permissions**:
   - Custom role creation
   - Fine-grained permission management
   - Department-based access control

## Troubleshooting

### Common Issues

1. **"Organization Management" not visible in dropdown**
   - Ensure user has 'owner' role
   - Check browser local storage for correct user data
   - Verify JWT token includes role information

2. **API calls failing**
   - Verify JWT token is valid and not expired
   - Check user has owner permissions in database
   - Ensure backend server is running and routes are registered

3. **Member role updates not working**
   - Verify roleId exists in database and corresponds to valid role
   - Check if trying to modify own role (not allowed)
   - Ensure target user belongs to same organization

4. **Organization profile updates failing**
   - Check user has owner role for the organization
   - Verify organization exists and user belongs to it
   - Ensure required fields are provided

### Debug Information

Enable debug mode by checking browser console for API call logs and any error messages. The application includes comprehensive error handling and user-friendly feedback messages.

## Support

For issues or questions regarding the Organization Owner Account Management features:

1. Check this documentation first
2. Review the backend API logs for error details  
3. Verify database seeding completed successfully
4. Test with sample accounts to isolate issues
5. Check browser console for frontend errors

The implementation follows ZipClinical's existing design patterns and security standards while providing comprehensive organization management capabilities specifically for organization owners. 