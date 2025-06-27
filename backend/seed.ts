import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { ROLES, PERMISSIONS } from './constants';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create roles
  const roles = [
    {
      name: 'owner',
      displayName: 'Owner',
      description: 'Company owner with full access to all features including member management, role management, and company profile management',
      permissions: {
        // User permissions
        [PERMISSIONS.USERS_CREATE]: true,
        [PERMISSIONS.USERS_READ]: true,
        [PERMISSIONS.USERS_UPDATE]: true,
        [PERMISSIONS.USERS_DELETE]: true,
        [PERMISSIONS.USERS_INVITE]: true,
        [PERMISSIONS.USERS_ROLES_UPDATE]: true,

        // Company permissions
        [PERMISSIONS.COMPANY_READ]: true,
        [PERMISSIONS.COMPANY_UPDATE]: true,
        [PERMISSIONS.COMPANY_DELETE]: true,
        [PERMISSIONS.COMPANY_BILLING]: true,
        [PERMISSIONS.COMPANY_SETTINGS]: true,

        // Project permissions
        [PERMISSIONS.PROJECTS_CREATE]: true,
        [PERMISSIONS.PROJECTS_READ]: true,
        [PERMISSIONS.PROJECTS_UPDATE]: true,
        [PERMISSIONS.PROJECTS_DELETE]: true,
        [PERMISSIONS.PROJECTS_MANAGE]: true,

        // Team permissions
        [PERMISSIONS.TEAM_VIEW]: true,
        [PERMISSIONS.TEAM_INVITE]: true,
        [PERMISSIONS.TEAM_REMOVE]: true,
        [PERMISSIONS.TEAM_ROLES]: true,

        // Admin permissions
        [PERMISSIONS.ADMIN_DASHBOARD]: true,
        [PERMISSIONS.ADMIN_ANALYTICS]: true,
        [PERMISSIONS.ADMIN_REPORTS]: true,
        [PERMISSIONS.ADMIN_AUDIT]: true,
      },
      isSystem: true
    },
    {
      name: 'admin',
      displayName: 'Administrator',
      description: 'Administrator with advanced permissions but cannot manage company profile or remove owners',
      permissions: {
        // User permissions
        [PERMISSIONS.USERS_CREATE]: true,
        [PERMISSIONS.USERS_READ]: true,
        [PERMISSIONS.USERS_UPDATE]: true,
        [PERMISSIONS.USERS_DELETE]: false,
        [PERMISSIONS.USERS_INVITE]: true,
        [PERMISSIONS.USERS_ROLES_UPDATE]: false,

        // Company permissions
        [PERMISSIONS.COMPANY_READ]: true,
        [PERMISSIONS.COMPANY_UPDATE]: false,
        [PERMISSIONS.COMPANY_DELETE]: false,
        [PERMISSIONS.COMPANY_BILLING]: false,
        [PERMISSIONS.COMPANY_SETTINGS]: false,

        // Project permissions
        [PERMISSIONS.PROJECTS_CREATE]: true,
        [PERMISSIONS.PROJECTS_READ]: true,
        [PERMISSIONS.PROJECTS_UPDATE]: true,
        [PERMISSIONS.PROJECTS_DELETE]: true,
        [PERMISSIONS.PROJECTS_MANAGE]: true,

        // Team permissions
        [PERMISSIONS.TEAM_VIEW]: true,
        [PERMISSIONS.TEAM_INVITE]: false,
        [PERMISSIONS.TEAM_REMOVE]: false,
        [PERMISSIONS.TEAM_ROLES]: false,

        // Admin permissions
        [PERMISSIONS.ADMIN_DASHBOARD]: true,
        [PERMISSIONS.ADMIN_ANALYTICS]: true,
        [PERMISSIONS.ADMIN_REPORTS]: true,
        [PERMISSIONS.ADMIN_AUDIT]: false,
      },
      isSystem: true
    },
    {
      name: 'user',
      displayName: 'User',
      description: 'Regular user with basic access permissions',
      permissions: {
        // User permissions
        [PERMISSIONS.USERS_CREATE]: false,
        [PERMISSIONS.USERS_READ]: true,
        [PERMISSIONS.USERS_UPDATE]: false,
        [PERMISSIONS.USERS_DELETE]: false,
        [PERMISSIONS.USERS_INVITE]: false,
        [PERMISSIONS.USERS_ROLES_UPDATE]: false,

        // Company permissions
        [PERMISSIONS.COMPANY_READ]: true,
        [PERMISSIONS.COMPANY_UPDATE]: false,
        [PERMISSIONS.COMPANY_DELETE]: false,
        [PERMISSIONS.COMPANY_BILLING]: false,
        [PERMISSIONS.COMPANY_SETTINGS]: false,

        // Project permissions
        [PERMISSIONS.PROJECTS_CREATE]: true,
        [PERMISSIONS.PROJECTS_READ]: true,
        [PERMISSIONS.PROJECTS_UPDATE]: true,
        [PERMISSIONS.PROJECTS_DELETE]: false,
        [PERMISSIONS.PROJECTS_MANAGE]: false,

        // Team permissions
        [PERMISSIONS.TEAM_VIEW]: true,
        [PERMISSIONS.TEAM_INVITE]: false,
        [PERMISSIONS.TEAM_REMOVE]: false,
        [PERMISSIONS.TEAM_ROLES]: false,

        // Admin permissions
        [PERMISSIONS.ADMIN_DASHBOARD]: false,
        [PERMISSIONS.ADMIN_ANALYTICS]: false,
        [PERMISSIONS.ADMIN_REPORTS]: false,
        [PERMISSIONS.ADMIN_AUDIT]: false,
      },
      isSystem: true
    }
  ];

  for (const roleData of roles) {
    await prisma.role.upsert({
      where: { name: roleData.name },
      update: {
        displayName: roleData.displayName,
        description: roleData.description,
        permissions: roleData.permissions,
        isSystem: roleData.isSystem
      },
      create: roleData
    });
    console.log(`✓ Created/Updated role: ${roleData.displayName}`);
  }

  // Create sample organizations
  const organizations = [
    {
      name: 'Emergency Department',
      description: 'Emergency and urgent care services',
      isActive: true
    },
    {
      name: 'Cardiology Department',
      description: 'Heart and cardiovascular care',
      isActive: true
    },
    {
      name: 'Pediatrics Department',
      description: 'Child healthcare services',
      isActive: true
    }
  ];

  for (const orgData of organizations) {
    await prisma.organization.upsert({
      where: { name: orgData.name },
      update: orgData,
      create: orgData
    });
    console.log(`✓ Created/Updated organization: ${orgData.name}`);
  }

  // Create a sample company
  const company = await prisma.company.upsert({
    where: { name: 'ZipClinical Healthcare' },
    update: {
      description: 'Leading AI-powered medical coding and healthcare solutions',
      website: 'https://zipclinical.com',
      plan: 'enterprise'
    },
    create: {
      name: 'ZipClinical Healthcare',
      description: 'Leading AI-powered medical coding and healthcare solutions',
      website: 'https://zipclinical.com',
      plan: 'enterprise'
    }
  });

  // Create sample owner user
  const ownerRole = await prisma.role.findUnique({ where: { name: 'owner' } });
  const adminRole = await prisma.role.findUnique({ where: { name: 'admin' } });
  const userRole = await prisma.role.findUnique({ where: { name: 'user' } });

  if (ownerRole && adminRole && userRole) {
    const hashedPassword = await bcrypt.hash('password123', 12);
    
    // Create owner
    await prisma.user.upsert({
      where: { email: 'owner@zipclinical.com' },
      update: {},
      create: {
        email: 'owner@zipclinical.com',
        password: hashedPassword,
        firstName: 'Company',
        lastName: 'Owner',
        emailVerified: true,
        isActive: true,
        isAdmin: true,
        companyId: company.id,
        roleId: ownerRole.id
      }
    });

    // Create admin
    await prisma.user.upsert({
      where: { email: 'admin@zipclinical.com' },
      update: {},
      create: {
        email: 'admin@zipclinical.com',
        password: hashedPassword,
        firstName: 'System',
        lastName: 'Administrator',
        emailVerified: true,
        isActive: true,
        isAdmin: true,
        companyId: company.id,
        roleId: adminRole.id
      }
    });

    // Create regular user
    await prisma.user.upsert({
      where: { email: 'user@zipclinical.com' },
      update: {},
      create: {
        email: 'user@zipclinical.com',
        password: hashedPassword,
        firstName: 'Regular',
        lastName: 'User',
        emailVerified: true,
        isActive: true,
        isAdmin: false,
        companyId: company.id,
        roleId: userRole.id
      }
    });

    console.log('✓ Created sample users:');
    console.log('  - Owner: owner@zipclinical.com (password: password123)');
    console.log('  - Admin: admin@zipclinical.com (password: password123)');
    console.log('  - User: user@zipclinical.com (password: password123)');
  }

  // TODO: Add task management seed data after Prisma client regeneration
  // Uncomment and run after: npx prisma generate

  // // Create sample task statuses
  // const taskStatuses = [
  //   { name: 'To Do', color: '#6B7280', isActive: true },
  //   { name: 'In Progress', color: '#3B82F6', isActive: true },
  //   { name: 'Review', color: '#F59E0B', isActive: true },
  //   { name: 'Completed', color: '#10B981', isActive: true },
  //   { name: 'On Hold', color: '#EF4444', isActive: true }
  // ];

  // for (const statusData of taskStatuses) {
  //   await prisma.taskStatus.upsert({
  //     where: { name: statusData.name },
  //     update: statusData,
  //     create: statusData
  //   });
  //   console.log(`✓ Created/Updated task status: ${statusData.name}`);
  // }

  // // Create sample task types
  // const taskTypes = [
  //   { name: 'Medical Review', color: '#DC2626', isActive: true },
  //   { name: 'Documentation', color: '#059669', isActive: true },
  //   { name: 'Patient Follow-up', color: '#7C3AED', isActive: true },
  //   { name: 'Lab Review', color: '#DB2777', isActive: true },
  //   { name: 'Consultation', color: '#2563EB', isActive: true },
  //   { name: 'Emergency', color: '#EA580C', isActive: true }
  // ];

  // for (const typeData of taskTypes) {
  //   await prisma.taskType.upsert({
  //     where: { name: typeData.name },
  //     update: typeData,
  //     create: typeData
  //   });
  //   console.log(`✓ Created/Updated task type: ${typeData.name}`);
  // }

  // // Create sample task templates
  // const taskTags = [
  //   { name: 'Standard Checkup', color: '#0891B2', isActive: true },
  //   { name: 'Post-Op Follow-up', color: '#BE185D', isActive: true },
  //   { name: 'Emergency Assessment', color: '#DC2626', isActive: true },
  //   { name: 'Lab Results Review', color: '#059669', isActive: true },
  //   { name: 'Specialist Referral', color: '#7C3AED', isActive: true }
  // ];

  // for (const templateData of taskTags) {
  //   await prisma.taskTag.upsert({
  //     where: { name: templateData.name },
  //     update: templateData,
  //     create: templateData
  //   });
  //   console.log(`✓ Created/Updated task template: ${templateData.name}`);
  // }

  console.log('Database seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  }); 