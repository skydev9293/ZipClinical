import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { MESSAGES, BCRYPT_SALT_ROUNDS } from '../constants';

const prisma = new PrismaClient();

interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  avatar?: string;
  organizationId?: string;
}

interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

interface UpdateEmailRequest {
  newEmail: string;
  password: string;
}

const deleteUser = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.params.id;
  await prisma.user.delete({
    where: { id: userId }
  });
  responseHandler.success(res, 'User deleted successfully');
});

const getOneUser = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      isActive: true,
      createdAt: true,
      updatedAt: true
    }
  });

  if (!user) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  responseHandler.success(res, 'User retrieved successfully', { user });
});

const updateUser = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { firstName, lastName, avatar, organizationId } = req.body;
  console.log(organizationId);
  const userId = req.body.id;

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      ...(avatar && { avatar }),
      ...({ organizationId: organizationId ? organizationId : null })
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      avatar: true,
      emailVerified: true,
      isActive: true,
      isAdmin: true,
      updatedAt: true,
      organization: true
    }
  });
  console.log('updated User', updatedUser);
  responseHandler.success(res, MESSAGES.SUCCESS.PROFILE_UPDATED, { user: updatedUser });
});

const getUsers = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const users = await prisma.user.findMany({
    where: { isActive: true, isAdmin: false },
    include: {
      organization: true,
      role: true,
      individualSubscription: true,
      organizationOwnership: {
        include: {
          organization: true
        }
      },
      seatSubscriptions: {
        include: {
          organizationSubscription: {
            include: {
              organization: true
            }
          }
        }
      },
      promoCodeUsage: true
    },
    orderBy: { createdAt: 'desc' }
  });
  responseHandler.success(res, 'Users retrieved successfully', { users });
});


const getProfile = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    include: {
      organization: true,
      role: true
    }
  });

  if (!user) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  responseHandler.success(res, 'Profile retrieved successfully', { user });
});

const updateProfile = catchAsync(async (req: Request<{}, {}, UpdateProfileRequest>, res: Response): Promise<void> => {
  const { firstName, lastName, avatar, organizationId } = req.body;
  const userId = req.user!.userId;

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      ...(avatar && { avatar }),
      ...(organizationId && { organizationId })
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      avatar: true,
      emailVerified: true,
      isActive: true,
      isAdmin: true,
      updatedAt: true,
      organization: true
    }
  });
  console.log('updated User', updatedUser);
  responseHandler.success(res, MESSAGES.SUCCESS.PROFILE_UPDATED, { user: updatedUser });
});

const changePassword = catchAsync(async (req: Request<{}, {}, ChangePasswordRequest>, res: Response): Promise<void> => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user!.userId;

  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user || !user.password) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
  if (!isCurrentPasswordValid) {
    return responseHandler.badRequest(res, 'Current password is incorrect');
  }

  const isSamePassword = await bcrypt.compare(newPassword, user.password);
  if (isSamePassword) {
    return responseHandler.badRequest(res, 'New password must be different from current password');
  }

  const hashedNewPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedNewPassword }
  });

  responseHandler.success(res, MESSAGES.SUCCESS.PASSWORD_RESET);
});

const transferToOrganization = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { 
    companyName, 
    companyDescription,
    weekdayStartTime,
    weekdayEndTime,
    weekendStartTime,
    weekendEndTime,
    timezone,
    defaultDueTimeOffset
  } = req.body;
  const userId = req.user!.userId;

  if (!companyName) {
    return responseHandler.badRequest(res, 'Company name is required');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      organization: true,
      role: true
    }
  });

  if (!user) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  if (user.organizationId) {
    return responseHandler.badRequest(res, 'User is already part of an organization');
  }

  // Get the owner role
  const ownerRole = await prisma.role.findUnique({
    where: { name: 'owner' }
  });

  if (!ownerRole) {
    return responseHandler.error(res, 'Owner role not found. Please seed the database.');
  }

  const result = await prisma.$transaction(async (tx) => {
    // Create the organization
    const organization = await tx.organization.create({
      data: {
        name: companyName,
        description: companyDescription || '',
        weekdayStartTime,
        weekdayEndTime,
        weekendStartTime,
        weekendEndTime,
        timezone,
        defaultDueTimeOffset
      }
    });

    // Update the user to be owner of the new organization
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        organizationId: organization.id,
        roleId: ownerRole.id
      },
      include: {
        organization: true,
        role: true
      }
    });

    return { user: updatedUser, organization };
  });

  const { password: _, verificationToken, resetToken, ...userResponse } = result.user;

  responseHandler.success(res, 'Successfully transferred to organization account', {
    user: userResponse,
    organization: result.organization
  });
});

const deleteAccount = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: true,
      organization: {
        include: {
          users: {
            where: { isActive: true },
            include: { role: true }
          }
        }
      }
    }
  });

  if (!user) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  if (user.role.name === 'owner') {
    const activeOwners = user.organization?.users.filter(u => u.role.name === 'owner');
    if (activeOwners?.length === 1) {
      return responseHandler.badRequest(
        res,
        'Cannot delete account. You are the only owner of the company. Please transfer ownership or delete the company first.'
      );
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      isActive: false,
      email: `deleted_${Date.now()}_${user.email}`
    }
  });

  responseHandler.success(res, 'Account deleted successfully');
});

export {
  getProfile,
  updateProfile,
  changePassword,
  transferToOrganization,
  deleteAccount,
  getUsers,
  getOneUser,
  updateUser,
  deleteUser
};