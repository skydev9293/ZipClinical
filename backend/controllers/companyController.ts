import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { MESSAGES, ROLES, COMPANY_PLANS } from '../constants';

const prisma = new PrismaClient();

interface UpdateCompanyRequest {
  name?: string;
  description?: string;
  website?: string;
  logo?: string;
}

interface UpdateCompanyPlanRequest {
  plan: string;
}

const getCompany = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { companyId } = req.user!;

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: {
      users: {
        where: { isActive: true },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          avatar: true,
          isAdmin: true,
          createdAt: true,
          role: {
            select: {
              id: true,
              name: true,
              displayName: true
            }
          }
        },
        orderBy: [
          { role: { name: 'asc' } },
          { firstName: 'asc' }
        ]
      },
      _count: {
        select: {
          users: {
            where: { isActive: true }
          }
        }
      }
    }
  });

  if (!company) {
    return responseHandler.notFound(res, 'Company not found');
  }

  responseHandler.success(res, 'Company information retrieved successfully', { company });
});

const updateCompany = catchAsync(async (req: Request<{}, {}, UpdateCompanyRequest>, res: Response): Promise<void> => {
  const { name, description, website, logo } = req.body;
  const { companyId, roleName } = req.user!;

  if (roleName !== ROLES.OWNER) {
    return responseHandler.forbidden(res, 'Only company owners can update company information');
  }

  const updatedCompany = await prisma.company.update({
    where: { id: companyId },
    data: {
      ...(name && { name }),
      ...(description !== undefined && { description }),
      ...(website !== undefined && { website }),
      ...(logo !== undefined && { logo })
    },
    select: {
      id: true,
      name: true,
      description: true,
      website: true,
      logo: true,
      plan: true,
      isActive: true,
      createdAt: true,
      updatedAt: true
    }
  });

  responseHandler.success(res, MESSAGES.SUCCESS.COMPANY_UPDATED, { company: updatedCompany });
});

const getCompanyStats = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { companyId } = req.user!;

  const [
    totalUsers,
    activeUsers,
    ownerCount,
    adminCount,
    developerCount,
    viewerCount,
    company
  ] = await Promise.all([
    prisma.user.count({
      where: { companyId }
    }),
    prisma.user.count({
      where: { companyId, isActive: true }
    }),
    prisma.user.count({
      where: {
        companyId,
        isActive: true,
        role: { name: ROLES.OWNER }
      }
    }),
    prisma.user.count({
      where: {
        companyId,
        isActive: true,
        role: { name: ROLES.ADMIN }
      }
    }),
    prisma.user.count({
      where: {
        companyId,
        isActive: true,
        role: { name: ROLES.DEVELOPER }
      }
    }),
    prisma.user.count({
      where: {
        companyId,
        isActive: true,
        role: { name: ROLES.VIEWER }
      }
    }),
    prisma.company.findUnique({
      where: { id: companyId },
      select: {
        createdAt: true,
        plan: true
      }
    })
  ]);

  const stats = {
    users: {
      total: totalUsers,
      active: activeUsers,
      inactive: totalUsers - activeUsers
    },
    roles: {
      owners: ownerCount,
      admins: adminCount,
      developers: developerCount,
      viewers: viewerCount
    },
    company: {
      createdAt: company?.createdAt,
      plan: company?.plan,
      daysActive: company?.createdAt 
        ? Math.floor((Date.now() - company.createdAt.getTime()) / (1000 * 60 * 60 * 24))
        : 0
    }
  };

  responseHandler.success(res, 'Company statistics retrieved successfully', { stats });
});

const updatePlan = catchAsync(async (req: Request<{}, {}, UpdateCompanyPlanRequest>, res: Response): Promise<void> => {
  const { plan } = req.body;
  const { companyId, roleName } = req.user!;

  if (roleName !== ROLES.OWNER) {
    return responseHandler.forbidden(res, 'Only company owners can update the company plan');
  }

  if (!Object.values(COMPANY_PLANS).includes(plan as any)) {
    return responseHandler.badRequest(res, 'Invalid plan specified');
  }

  const updatedCompany = await prisma.company.update({
    where: { id: companyId },
    data: { plan },
    select: {
      id: true,
      name: true,
      plan: true,
      updatedAt: true
    }
  });

  responseHandler.success(res, 'Company plan updated successfully', { company: updatedCompany });
});

const deleteCompany = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { companyId, roleName } = req.user!;

  if (roleName !== ROLES.OWNER) {
    return responseHandler.forbidden(res, 'Only company owners can delete the company');
  }

  const ownerCount = await prisma.user.count({
    where: {
      companyId,
      isActive: true,
      role: { name: ROLES.OWNER }
    }
  });

  if (ownerCount > 1) {
    return responseHandler.badRequest(
      res,
      'Cannot delete company with multiple owners. Please remove other owners first or transfer ownership.'
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: companyId },
      data: { isActive: false }
    });

    await tx.user.updateMany({
      where: { companyId },
      data: { isActive: false }
    });
  });

  responseHandler.success(res, 'Company deleted successfully');
});

const getMembers = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { companyId } = req.user!;
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
  const role = req.query.role as string;
  const search = req.query.search as string;
  const skip = (page - 1) * limit;

  const whereClause: any = {
    companyId,
    isActive: true
  };

  if (role) {
    whereClause.role = { name: role };
  }

  if (search) {
    whereClause.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } }
    ];
  }

  const [members, total] = await Promise.all([
    prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        emailVerified: true,
        isAdmin: true,
        createdAt: true,
        updatedAt: true,
        role: {
          select: {
            id: true,
            name: true,
            displayName: true,
            description: true
          }
        }
      },
      orderBy: [
        { role: { name: 'asc' } },
        { firstName: 'asc' }
      ],
      skip,
      take: limit
    }),
    prisma.user.count({ where: whereClause })
  ]);

  const pagination = {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  };

  responseHandler.paginated(res, 'Company members retrieved successfully', members, pagination);
});

const getSettings = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { companyId } = req.user!;

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: {
      id: true,
      name: true,
      description: true,
      website: true,
      logo: true,
      plan: true,
      isActive: true,
      createdAt: true,
      updatedAt: true
    }
  });

  if (!company) {
    return responseHandler.notFound(res, 'Company not found');
  }

  const settings = {
    company
  };

  responseHandler.success(res, 'Company settings retrieved successfully', { settings });
});

const getCompanyMembers = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { companyId, roleName } = req.user!;

  // Only company owners can access member management
  if (roleName !== ROLES.OWNER) {
    return responseHandler.forbidden(res, 'Only company owners can manage members');
  }

  const members = await prisma.user.findMany({
    where: { 
      companyId,
      isActive: true 
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      avatar: true,
      isActive: true,
      isAdmin: true,
      createdAt: true,
      organizationId: true,
      organization: {
        select: {
          id: true,
          name: true
        }
      },
      role: {
        select: {
          id: true,
          name: true,
          displayName: true,
          description: true
        }
      }
    },
    orderBy: [
      { role: { name: 'asc' } },
      { firstName: 'asc' }
    ]
  });

  responseHandler.success(res, 'Company members retrieved successfully', { members });
});

const updateMemberRole = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { memberId, roleId } = req.body;
  const { companyId, roleName, userId } = req.user!;

  // Only company owners can update member roles
  if (roleName !== ROLES.OWNER) {
    return responseHandler.forbidden(res, 'Only company owners can update member roles');
  }

  // Can't update own role
  if (memberId === userId) {
    return responseHandler.badRequest(res, 'Cannot update your own role');
  }

  const member = await prisma.user.findFirst({
    where: {
      id: memberId,
      companyId,
      isActive: true
    },
    include: { role: true }
  });

  if (!member) {
    return responseHandler.notFound(res, 'Member not found in your company');
  }

  const newRole = await prisma.role.findUnique({
    where: { id: roleId }
  });

  if (!newRole) {
    return responseHandler.badRequest(res, 'Invalid role specified');
  }

  const updatedMember = await prisma.user.update({
    where: { id: memberId },
    data: { roleId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: {
        select: {
          id: true,
          name: true,
          displayName: true
        }
      }
    }
  });

  responseHandler.success(res, 'Member role updated successfully', { member: updatedMember });
});

const updateMemberOrganization = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { memberId, organizationId } = req.body;
  const { companyId, roleName } = req.user!;

  // Only company owners can update member organizations
  if (roleName !== ROLES.OWNER) {
    return responseHandler.forbidden(res, 'Only company owners can update member organizations');
  }

  const member = await prisma.user.findFirst({
    where: {
      id: memberId,
      companyId,
      isActive: true
    }
  });

  if (!member) {
    return responseHandler.notFound(res, 'Member not found in your company');
  }

  // Verify organization exists if provided
  if (organizationId) {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId }
    });

    if (!organization) {
      return responseHandler.badRequest(res, 'Invalid organization specified');
    }
  }

  const updatedMember = await prisma.user.update({
    where: { id: memberId },
    data: { organizationId: organizationId || null },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      organization: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  responseHandler.success(res, 'Member organization updated successfully', { member: updatedMember });
});

const removeMember = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { memberId } = req.params;
  const { companyId, roleName, userId } = req.user!;

  // Only company owners can remove members
  if (roleName !== ROLES.OWNER) {
    return responseHandler.forbidden(res, 'Only company owners can remove members');
  }

  // Can't remove yourself
  if (memberId === userId) {
    return responseHandler.badRequest(res, 'Cannot remove yourself from the company');
  }

  const member = await prisma.user.findFirst({
    where: {
      id: memberId,
      companyId,
      isActive: true
    },
    include: { role: true }
  });

  if (!member) {
    return responseHandler.notFound(res, 'Member not found in your company');
  }

  // Check if this is the last owner
  if (member.role.name === ROLES.OWNER) {
    const ownerCount = await prisma.user.count({
      where: {
        companyId,
        isActive: true,
        role: { name: ROLES.OWNER }
      }
    });

    if (ownerCount <= 1) {
      return responseHandler.badRequest(res, 'Cannot remove the last owner of the company');
    }
  }

  await prisma.user.update({
    where: { id: memberId },
    data: { 
      isActive: false,
      email: `removed_${Date.now()}_${member.email}` // Prevent email conflicts
    }
  });

  responseHandler.success(res, 'Member removed successfully');
});

const getCompanyRoles = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { roleName } = req.user!;

  // Only company owners can view roles
  if (roleName !== ROLES.OWNER) {
    return responseHandler.forbidden(res, 'Only company owners can view roles');
  }

  const roles = await prisma.role.findMany({
    select: {
      id: true,
      name: true,
      displayName: true,
      description: true,
      permissions: true,
      isSystem: true,
      _count: {
        select: {
          users: {
            where: { isActive: true }
          }
        }
      }
    },
    orderBy: { name: 'asc' }
  });

  responseHandler.success(res, 'Roles retrieved successfully', { roles });
});

export {
  getCompany,
  updateCompany,
  getCompanyStats,
  updatePlan,
  deleteCompany,
  getSettings,
  getCompanyMembers,
  updateMemberRole,
  updateMemberOrganization,
  removeMember,
  getCompanyRoles
};