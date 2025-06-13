import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  transactionOptions: {
    maxWait: 2000,
    timeout: 5000,
  }
});

interface RoleData {
  name: string;
  displayName: string;
  description: string;
  permissions: Record<string, boolean>;
  isSystem: boolean;
}

const roles: RoleData[] = [
  {
    name: 'owner',
    displayName: 'Owner',
    description: 'Company owner with full access to all features and settings',
    permissions: {
      // User management
      'users.create': true,
      'users.read': true,
      'users.update': true,
      'users.delete': true,
      'users.invite': true,
      'users.roles.update': true,
      
      // Company management
      'company.read': true,
      'company.update': true,
      'company.delete': true,
      'company.billing': true,
      'company.settings': true,
      
      // Project management (if you have projects)
      'projects.create': true,
      'projects.read': true,
      'projects.update': true,
      'projects.delete': true,
      'projects.manage': true,
      
      // Administrative
      'admin.dashboard': true,
      'admin.analytics': true,
      'admin.reports': true,
      'admin.audit': true,
      
      // Team management
      'team.view': true,
      'team.invite': true,
      'team.remove': true,
      'team.roles': true
    },
    isSystem: true
  },
  {
    name: 'admin',
    displayName: 'Administrator',
    description: 'Administrator with elevated privileges for user and project management',
    permissions: {
      // User management (limited)
      'users.create': true,
      'users.read': true,
      'users.update': true,
      'users.invite': true,
      'users.delete': false,
      'users.roles.update': false,
      
      // Company management (limited)
      'company.read': true,
      'company.update': false,
      'company.delete': false,
      'company.billing': false,
      'company.settings': true,
      
      // Project management
      'projects.create': true,
      'projects.read': true,
      'projects.update': true,
      'projects.delete': true,
      'projects.manage': true,
      
      // Administrative (limited)
      'admin.dashboard': true,
      'admin.analytics': true,
      'admin.reports': true,
      'admin.audit': false,
      
      // Team management
      'team.view': true,
      'team.invite': true,
      'team.remove': false,
      'team.roles': false
    },
    isSystem: true
  },
  {
    name: 'developer',
    displayName: 'Developer',
    description: 'Developer with access to projects and development tools',
    permissions: {
      'users.create': false,
      'users.read': true,
      'users.update': false,
      'users.invite': false,
      'users.delete': false,
      'users.roles.update': false,
      
      'company.read': true,
      'company.update': false,
      'company.delete': false,
      'company.billing': false,
      'company.settings': false,
      
      'projects.create': true,
      'projects.read': true,
      'projects.update': true,
      'projects.delete': false,
      'projects.manage': false,
      
      'admin.dashboard': false,
      'admin.analytics': false,
      'admin.reports': false,
      'admin.audit': false,
      
      // Team management
      'team.view': true,
      'team.invite': false,
      'team.remove': false,
      'team.roles': false
    },
    isSystem: true
  },
  {
    name: 'viewer',
    displayName: 'Viewer',
    description: 'Read-only access to projects and company information',
    permissions: {
      // User management
      'users.create': false,
      'users.read': true,
      'users.update': false,
      'users.invite': false,
      'users.delete': false,
      'users.roles.update': false,
      
      // Company management
      'company.read': true,
      'company.update': false,
      'company.delete': false,
      'company.billing': false,
      'company.settings': false,
      
      // Project management
      'projects.create': false,
      'projects.read': true,
      'projects.update': false,
      'projects.delete': false,
      'projects.manage': false,
      
      // Administrative
      'admin.dashboard': false,
      'admin.analytics': false,
      'admin.reports': false,
      'admin.audit': false,
      
      // Team management
      'team.view': true,
      'team.invite': false,
      'team.remove': false,
      'team.roles': false
    },
    isSystem: true
  }
];

async function seedRoles(): Promise<void> {
  console.log('🌱 Seeding roles...');

  try {
    for (const roleData of roles) {
      // Check if role already exists
      const existingRole = await prisma.role.findUnique({
        where: { name: roleData.name }
      });

      if (existingRole) {
        // Update existing role
        await prisma.role.update({
          where: { name: roleData.name },
          data: {
            displayName: roleData.displayName,
            description: roleData.description,
            permissions: roleData.permissions,
            isSystem: roleData.isSystem
          }
        });
        console.log(`🔄 Updated role: ${roleData.displayName}`);
      } else {
        // Create new role
        await prisma.role.create({
          data: roleData
        });
        console.log(`✅ Created role: ${roleData.displayName}`);
      }
    }

    console.log('🎉 Roles seeded successfully!');
  } catch (error) {
    console.error('❌ Error seeding roles:', error);
    throw error;
  }
}

async function seedDatabase(): Promise<void> {
  try {
    console.log('🚀 Starting database seed...');
    
    await seedRoles();
    
    console.log('✨ Database seeded successfully!');
  } catch (error) {
    console.error('💥 Database seed failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  seedDatabase();
}

export { seedDatabase, seedRoles };