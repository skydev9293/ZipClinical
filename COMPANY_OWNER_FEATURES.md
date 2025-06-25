# Company Owner Account Management Features

This document describes the newly implemented Organization Account Management features specifically designed for team owners in the ZipClinical platform.

## Overview

Team owners now have access to comprehensive company management features that allow them to:

1. **Member Management** - Manage team members, their roles, and organization assignments
2. **Role Management** - View and understand the different roles within the company
3. **Company Profile Management** - Update company information and settings

## Role Hierarchy

The system supports three main roles:

### 1. Owner
- **Full company control**: Complete access to all features
- **Member management**: Can invite, edit, and remove team members
- **Role assignment**: Can assign any role to team members
- **Company profile**: Can update company information, settings, and billing
- **Organization management**: Can assign members to different organizations/departments
- **Billing and plan management**: Can change company plans and manage billing

### 2. Admin  
- **Administrative access**: Advanced permissions for day-to-day operations
- **Limited member management**: Can view and edit some user information
- **Content management**: Can manage prompts, organizations, and user data
- **Cannot**: Change company profile, manage billing, assign owner roles, or remove owners

### 3. User
- **Basic access**: Standard user permissions
- **Personal data**: Can manage their own profile and work
- **View-only**: Can view company information but cannot make changes
- **Cannot**: Manage other users, change company settings, or access admin features

## Features Implementation

### Backend Implementation

#### New API Endpoints (Owner Only)

```
GET    /api/company/members              - Get all company members
PUT    /api/company/members/:id/role     - Update member role
PUT    /api/company/members/:id/org      - Update member organization
DELETE /api/company/members/:id          - Remove member from company
GET    /api/company/roles               - Get all available roles
PUT    /api/company                     - Update company profile
```

#### Enhanced Company Controller

```typescript
// New functions added to companyController.ts
- getCompanyMembers()         - List all company members with roles/orgs
- updateMemberRole()          - Change a member's role
- updateMemberOrganization()  - Assign member to organization
- removeMember()              - Remove member from company
- getCompanyRoles()           - List all system roles
```

#### Security & Permissions

- All new endpoints require `requireOwner` middleware
- Protection against self-modification (owners can't change their own role)
- Last owner protection (can't remove the last owner)
- Proper role validation and organization assignment validation

### Frontend Implementation

#### Admin Portal: Company Management Page

**Location**: `/admin-portal/src/pages/CompanyManagement.tsx`

**Features**:
- Tabbed interface with three main sections
- Real-time data updates
- Responsive design with modals for editing
- Search and filtering capabilities

#### Navigation Integration

- Added "Company Management" menu item in admin portal
- Only visible to users with 'owner' role
- Integrated with existing layout and routing system

#### Three Main Tabs:

**1. Member Management Tab**
- View all company members in a comprehensive table
- Search members by name, email, or role
- Filter members by role type
- Edit member roles and organization assignments
- Remove members from the company
- Visual role indicators with color coding

**2. Role Management Tab**
- View all available system roles
- See role descriptions and permissions
- Display user count per role
- Visual distinction between system and custom roles

**3. Company Profile Tab**
- View and edit company information
- Update company name, description, and website
- View company statistics (member count, organizations, etc.)
- Display current plan and company creation date

## Database Schema

The implementation uses existing database models:

```prisma
model User {
  companyId      String?   @db.ObjectId
  company        Company?  @relation(fields: [companyId], references: [id])
  organizationId String?   @db.ObjectId
  organization   Organization? @relation(fields: [organizationId], references: [id])
  roleId         String    @db.ObjectId
  role           Role      @relation(fields: [roleId], references: [id])
  // ... other fields
}

model Company {
  name        String
  description String?
  website     String?
  logo        String?
  plan        String   @default("free")
  users       User[]
  // ... other fields
}

model Role {
  name        String @unique
  displayName String
  description String?
  permissions Json
  users       User[]
  // ... other fields
}
```

## Setup and Usage

### 1. Database Seeding

Run the seed script to set up roles and sample data:

```bash
cd backend
npm run seed
```

This creates:
- Three system roles (owner, admin, user) with proper permissions
- Sample organizations (Emergency, Cardiology, Pediatrics departments)
- Sample company (ZipClinical Healthcare)
- Test users for each role:
  - Owner: `owner@zipclinical.com` (password: password123)
  - Admin: `admin@zipclinical.com` (password: password123)  
  - User: `user@zipclinical.com` (password: password123)

### 2. Running the Application

**Backend**:
```bash
cd backend
npm install
npm run dev
```

**Admin Portal**:
```bash
cd admin-portal
npm install
npm run dev
```

### 3. Accessing Company Management

1. Log in to the admin portal using owner credentials
2. Navigate to "Company Management" in the sidebar
3. Use the three tabs to manage different aspects of your company

## Security Considerations

### 1. Role-Based Access Control
- Only owners can access company management features
- Middleware protection on all sensitive endpoints
- Frontend navigation items conditional based on user role

### 2. Data Validation
- Proper validation for role assignments
- Organization existence verification
- Prevention of self-modification by owners

### 3. Business Logic Protection
- Cannot remove the last owner from a company
- Cannot assign owner role to non-owners (prevented at API level)
- Email conflicts prevented when removing users

### 4. Audit Trail
- All member role changes are tracked
- Company profile updates are logged
- User removal actions are recorded

## API Usage Examples

### Get Company Members
```bash
GET /api/company/members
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
        "email": "john@company.com",
        "role": {
          "id": "...",
          "name": "admin",
          "displayName": "Administrator"
        },
        "organization": {
          "id": "...",
          "name": "Emergency Department"
        }
      }
    ]
  }
}
```

### Update Member Role
```bash
PUT /api/company/members/USER_ID/role
Authorization: Bearer <owner-jwt-token>
Content-Type: application/json

{
  "memberId": "USER_ID",
  "roleId": "ROLE_ID"
}
```

### Update Company Profile
```bash
PUT /api/company
Authorization: Bearer <owner-jwt-token>
Content-Type: application/json

{
  "name": "Updated Company Name",
  "description": "Updated description",
  "website": "https://newwebsite.com"
}
```

## Testing

### Manual Testing Steps

1. **Login as Owner**
   - Use `owner@zipclinical.com` / `password123`
   - Verify "Company Management" appears in navigation

2. **Test Member Management**
   - View all members in the table
   - Edit a member's role
   - Assign member to different organization
   - Try to remove a member (confirm protection for last owner)

3. **Test Role Management**
   - View all roles and their descriptions
   - Verify user counts per role

4. **Test Company Profile**
   - Edit company information
   - Verify changes are saved and displayed

5. **Test Access Control**
   - Login as admin or user
   - Verify "Company Management" does not appear
   - Try direct URL access (should be blocked)

### Role Permission Testing

- **Owner**: Should have access to all features
- **Admin**: Should NOT see Company Management in navigation
- **User**: Should NOT see Company Management in navigation

## Future Enhancements

1. **Bulk Operations**: Bulk role assignment and member management
2. **Advanced Permissions**: Fine-grained permission management per role
3. **Audit Logs**: Detailed logging of all company management actions
4. **Company Analytics**: Dashboard with company-wide statistics and insights
5. **Department Management**: Create and manage custom departments/organizations
6. **Invitation System**: Send email invitations for new team members
7. **Role Templates**: Pre-defined role templates for common use cases

## Troubleshooting

### Common Issues

1. **"Company Management" not visible**
   - Ensure user has 'owner' role
   - Check browser local storage for correct user data

2. **API calls failing**
   - Verify JWT token is valid and not expired
   - Check user has owner permissions
   - Ensure backend server is running

3. **Role updates not working**
   - Verify roleId exists in database
   - Check if trying to modify own role (not allowed)
   - Ensure target user belongs to same company

4. **Organization assignment issues**
   - Verify organization exists and is active
   - Check organizationId format is correct MongoDB ObjectId

### Debug Information

Enable debug mode in the admin portal by adding to localStorage:
```javascript
localStorage.setItem('debug', 'true');
```

This will show additional console logging for API calls and state changes.

## Support

For issues or questions regarding the Company Owner Account Management features:

1. Check this documentation first
2. Review the backend API logs for error details  
3. Verify database seeding completed successfully
4. Test with the provided sample accounts first
5. Check browser console for frontend errors

The implementation follows ZipClinical's existing patterns and security standards while providing comprehensive company management capabilities specifically for team owners. 