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

export {
  getCompany,
  updateCompany,
  getCompanyStats,
  updatePlan,
  deleteCompany,
  getMembers,
  getSettings
};