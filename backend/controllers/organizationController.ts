import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';

const prisma = new PrismaClient();

interface CreateOrganizationRequest {
  name: string;
  description?: string;
  isActive?: boolean;
}

interface UpdateOrganizationRequest extends CreateOrganizationRequest {
  id: string;
}

const getAllOrganizations = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const organizations = await prisma.organization.findMany({
    include: {
      parent: true,
      children: true,
      users: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      },
      _count: {
        select: {
          users: true,
          promptOrganizations: true
        }
      }
    },
    orderBy: [
      { isActive: 'desc' },
      { name: 'asc' }
    ]
  });

  responseHandler.success(res, 'Organizations retrieved successfully', { organizations });
});

const getOrganizationById = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const organization = await prisma.organization.findUnique({
    where: { id },
    include: {
      parent: true,
      children: true,
      users: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          isActive: true
        }
      },
      promptOrganizations: {
        include: {
          prompt: {
            select: {
              id: true,
              title: true,
              category: true,
              isActive: true
            }
          }
        }
      }
    }
  });

  if (!organization) {
    return responseHandler.notFound(res, 'Organization not found');
  }

  responseHandler.success(res, 'Organization retrieved successfully', { organization });
});

const createOrganization = catchAsync(async (req: Request<{}, {}, CreateOrganizationRequest>, res: Response): Promise<void> => {
  const {
    name,
    description,
    isActive = true
  } = req.body;


  const organization = await prisma.organization.create({
    data: {
      name,
      description,
      isActive
    },
    include: {
      parent: true,
      _count: {
        select: {
          users: true,
          promptOrganizations: true
        }
      }
    }
  });

  responseHandler.success(res, 'Organization created successfully', { organization });
});

const updateOrganization = catchAsync(async (req: Request<{}, {}, UpdateOrganizationRequest>, res: Response): Promise<void> => {
  const { id, ...updateData } = req.body;

  const existingOrganization = await prisma.organization.findUnique({
    where: { id }
  });

  if (!existingOrganization) {
    return responseHandler.notFound(res, 'Organization not found');
  }


  const organization = await prisma.organization.update({
    where: { id },
    data: {
      ...updateData
    },
    include: {
      parent: true,
      children: true,
      _count: {
        select: {
          users: true,
          promptOrganizations: true
        }
      }
    }
  });

  responseHandler.success(res, 'Organization updated successfully', { organization });
});

const deleteOrganization = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existingOrganization = await prisma.organization.findUnique({
    where: { id },
    include: {
      users: true,
      children: true
    }
  });

  if (!existingOrganization) {
    return responseHandler.notFound(res, 'Organization not found');
  }

  // Check if organization has users
  if (existingOrganization.users.length > 0) {
    return responseHandler.badRequest(res, 'Cannot delete organization with assigned users. Please reassign users first.');
  }

  // Check if organization has child organizations
  if (existingOrganization.children.length > 0) {
    return responseHandler.badRequest(res, 'Cannot delete organization with child organizations. Please delete or reassign child organizations first.');
  }

  await prisma.organization.delete({
    where: { id }
  });

  responseHandler.success(res, 'Organization deleted successfully');
});

const toggleOrganizationStatus = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { organizationId } = req.body;

  const existingOrganization = await prisma.organization.findUnique({
    where: { id: organizationId }
  });

  if (!existingOrganization) {
    return responseHandler.notFound(res, 'Organization not found');
  }

  const organization = await prisma.organization.update({
    where: { id: organizationId },
    data: { isActive: !existingOrganization.isActive }
  });

  const status = organization.isActive ? 'activated' : 'deactivated';
  responseHandler.success(res, `Organization ${status} successfully`, { organization });
});


const getOrganizationStats = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const totalOrganizations = await prisma.organization.count();
  const activeOrganizations = await prisma.organization.count({ where: { isActive: true } });
  
  const typeStats = await prisma.organization.groupBy({
    by: ['type'],
    _count: { type: true }
  });

  const organizationsWithUsers = await prisma.organization.count({
    where: {
      users: {
        some: {}
      }
    }
  });

  const organizationsWithPrompts = await prisma.organization.count({
    where: {
      promptOrganizations: {
        some: {}
      }
    }
  });

  const stats = {
    totalOrganizations,
    activeOrganizations,
    inactiveOrganizations: totalOrganizations - activeOrganizations,
    organizationsWithUsers,
    organizationsWithPrompts,
    typeStats
  };

  responseHandler.success(res, 'Organization statistics retrieved successfully', { stats });
});

const assignUsersToOrganization = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { organizationId, userIds } = req.body;

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId }
  });

  if (!organization) {
    return responseHandler.notFound(res, 'Organization not found');
  }

  // Update users to belong to this organization
  await prisma.user.updateMany({
    where: {
      id: { in: userIds }
    },
    data: {
      organizationId
    }
  });

  responseHandler.success(res, 'Users assigned to organization successfully');
});

export {
  getAllOrganizations,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  toggleOrganizationStatus,
  getOrganizationStats,
  assignUsersToOrganization
}; 