import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { AuthenticatedUser } from '../types/auth';
import { jwtService } from '../utils/jwt';
import { sendTeamInvitationEmail } from '../utils/email';

const prisma = new PrismaClient();

interface CreateOrganizationRequest {
  name: string;
  description?: string;
  isActive?: boolean;
  weekdayStartTime?: string;
  weekdayEndTime?: string;
  weekendStartTime?: string;
  weekendEndTime?: string;
  timezone?: string;
  defaultDueTimeOffset?: number;
}

interface UpdateOrganizationRequest extends CreateOrganizationRequest {
  id: string;
}

const getOrganizationProfile = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { organizationId } = req.user as AuthenticatedUser;
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      description: true,
      weekdayStartTime: true,
      weekdayEndTime: true,
      weekendStartTime: true,
      weekendEndTime: true,
      timezone: true,
      defaultDueTimeOffset: true,
      isActive: true,
      createdAt: true,
    }
  })
  responseHandler.success(res, 'Organization profile retrieved successfully', { organization });
});

const getAllOrganizations = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const organizations = await prisma.organization.findMany({
    include: {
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
    isActive = true,
    weekdayStartTime,
    weekdayEndTime,
    weekendStartTime,
    weekendEndTime,
    timezone,
    defaultDueTimeOffset
  } = req.body;

  const organization = await prisma.organization.create({
    data: {
      name,
      description,
      isActive,
      weekdayStartTime,
      weekdayEndTime,
      weekendStartTime,
      weekendEndTime,
      timezone,
      defaultDueTimeOffset
    },
    include: {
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
    }
  });

  if (!existingOrganization) {
    return responseHandler.notFound(res, 'Organization not found');
  }

  if (existingOrganization.users.length > 0) {
    return responseHandler.badRequest(res, 'Cannot delete organization with assigned users. Please reassign users first.');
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

const getOrganizationMembers = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { organizationId } = req.user!;
  console.log('organizationId', organizationId);
  const members = await prisma.user.findMany({
    where: {
      organizationId,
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
      seatType: true, // Include seat type in the response
      createdAt: true,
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

  responseHandler.success(res, 'Organization members retrieved successfully', { members });
});

const updateOrganizationMemberRole = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { memberId, roleId } = req.body;
  const { organizationId, roleName, userId } = req.user!;

  // Only organization owners can update member roles
  if (roleName !== 'owner') {
    return responseHandler.forbidden(res, 'Only organization owners can update member roles');
  }

  // Can't update own role
  if (memberId === userId) {
    return responseHandler.badRequest(res, 'Cannot update your own role');
  }

  const member = await prisma.user.findFirst({
    where: {
      id: memberId,
      organizationId,
      isActive: true
    },
    include: { role: true }
  });

  if (!member) {
    return responseHandler.notFound(res, 'Member not found in your organization');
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

const removeOrganizationMember = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { memberId } = req.params;
  const { organizationId, roleName, userId } = req.user!;

  // Only organization owners can remove members
  if (roleName !== 'owner') {
    return responseHandler.forbidden(res, 'Only organization owners can remove members');
  }

  // Can't remove yourself
  if (memberId === userId) {
    return responseHandler.badRequest(res, 'Cannot remove yourself from the organization');
  }

  const member = await prisma.user.findFirst({
    where: {
      id: memberId,
      organizationId,
      isActive: true
    },
    include: { role: true }
  });

  if (!member) {
    return responseHandler.notFound(res, 'Member not found in your organization');
  }

  // Check if this is the last owner
  if (member.role.name === 'owner') {
    const ownerCount = await prisma.user.count({
      where: {
        organizationId,
        isActive: true,
        role: { name: 'owner' }
      }
    });

    if (ownerCount <= 1) {
      return responseHandler.badRequest(res, 'Cannot remove the last owner of the organization');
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

const getOrganizationRoles = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { roleName } = req.user!;

  const roles = await prisma.role.findMany({
    where: {
      name: { in: ['owner', 'admin', 'user'] } // Only the three specified roles
    },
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

const updateOrganizationProfile = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { 
    name, 
    description, 
    weekdayStartTime,
    weekdayEndTime,
    weekendStartTime,
    weekendEndTime,
    timezone,
    defaultDueTimeOffset
  } = req.body;
  const { organizationId, roleName } = req.user!;

  // Only organization owners can update profile
  if (roleName !== 'owner') {
    return responseHandler.forbidden(res, 'Only organization owners can update organization profile');
  }

  const updatedOrganization = await prisma.organization.update({
    where: { id: organizationId },
    data: {
      ...(name && { name }),
      ...(description !== undefined && { description }),
      ...(weekdayStartTime !== undefined && { weekdayStartTime }),
      ...(weekdayEndTime !== undefined && { weekdayEndTime }),
      ...(weekendStartTime !== undefined && { weekendStartTime }),
      ...(weekendEndTime !== undefined && { weekendEndTime }),
      ...(timezone !== undefined && { timezone }),
      ...(defaultDueTimeOffset !== undefined && { defaultDueTimeOffset })
    },
    select: {
      id: true,
      name: true,
      description: true,
      weekdayStartTime: true,
      weekdayEndTime: true,
      weekendStartTime: true,
      weekendEndTime: true,
      timezone: true,
      defaultDueTimeOffset: true,
      isActive: true,
      createdAt: true,
      updatedAt: true
    }
  });

  responseHandler.success(res, 'Organization profile updated successfully', { organization: updatedOrganization });
});

const checkSeatAvailability = async (organizationId: string, seatType: 'ADVANCED' | 'LIMITED'): Promise<{ available: number, total: number }> => {
  const orgSubscription = await prisma.organizationSubscription.findFirst({
    where: { 
      organizationId,
      status: 'ACTIVE'
    },
    include: {
      seatSubscriptions: {
        where: { seatType }
      }
    }
  });

  if (!orgSubscription || orgSubscription.seatSubscriptions.length === 0) {
    return { available: 0, total: 0 };
  }

  const totalSeats = orgSubscription.seatSubscriptions.reduce((sum, sub) => sum + sub.quantity, 0);

  const usedSeats = await prisma.user.count({
    where: {
      organizationId,
      seatType,
      isActive: true
    }
  });

  return {
    available: Math.max(0, totalSeats - usedSeats),
    total: totalSeats
  };
};

const sendOrganizationInvitation = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { email, roleId, firstName, lastName, seatType } = req.body;
  const { organizationId, roleName, userId } = req.user!;

  if (!email || !roleId || !seatType) {
    return responseHandler.badRequest(res, 'Email, roleId, and seatType are required');
  }

  if (roleName !== 'owner') {
    return responseHandler.forbidden(res, 'Only organization owners can send invitations');
  }

  if (!['ADVANCED', 'LIMITED'].includes(seatType)) {
    return responseHandler.badRequest(res, 'Invalid seat type. Must be ADVANCED or LIMITED');
  }

  const seatAvailability = await checkSeatAvailability(organizationId, seatType);
  if (seatAvailability.available <= 0) {
    return responseHandler.badRequest(res, `No ${seatType.toLowerCase()} seats available. Please purchase additional seats first.`);
  }

  const role = await prisma.role.findFirst({
    where: {
      id: roleId,
      name: { in: ['owner', 'admin', 'user'] }
    }
  });

  if (!role) {
    return responseHandler.badRequest(res, 'Invalid role specified');
  }

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      isActive: true
    }
  });

  if (!organization || !organization.isActive) {
    return responseHandler.badRequest(res, 'Organization not found or inactive');
  }

  let existingUser = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      organizationId: true,
      isActive: true,
      firstName: true
    }
  });

  if (existingUser) {
    if (existingUser.organizationId) {
      return responseHandler.badRequest(res, 'User is already part of an organization');
    }
    
    const invitationToken = jwtService.generateRandomToken();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 7); // 7 days expiry

    await prisma.user.update({
      where: { email },
      data: {
        resetToken: invitationToken,
        resetTokenExpiry: expiryDate,
        roleId: roleId,
        seatType: seatType // Set the seat type for existing user
      }
    });

    const inviter = await prisma.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true }
    });

    const inviterName = `${inviter?.firstName} ${inviter?.lastName}`;

    await sendTeamInvitationEmail(
      email,
      inviterName,
      organization.name,
      invitationToken,
      organizationId
    );

    return responseHandler.success(res, 'Invitation sent successfully', {
      email,
      organization: organization.name,
      role: role.displayName,
      seatType
    });
  }

  const invitationToken = jwtService.generateRandomToken();
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 7);

  await prisma.user.create({
    data: {
      email,
      firstName: firstName || '', 
      lastName: lastName || '',
      password: null, 
      roleId: roleId,
      seatType: seatType, // Set the seat type for new user
      resetToken: invitationToken,
      resetTokenExpiry: expiryDate,
      isActive: false, 
      emailVerified: false,
      organizationId
    }
  });

  const inviter = await prisma.user.findUnique({
    where: { id: userId },
    select: { firstName: true, lastName: true }
  });

  const inviterName = `${inviter?.firstName} ${inviter?.lastName}`;

  await sendTeamInvitationEmail(
    email,
    inviterName,
    organization.name,
    invitationToken,
    organizationId
  );

  responseHandler.success(res, 'Invitation sent successfully', {
    email,
    organization: organization.name,
    role: role.displayName,
    seatType
  });
});

const acceptOrganizationInvitation = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { token, organizationId } = req.body;
  if (!token || !organizationId) {
    return responseHandler.badRequest(res, 'Token and organization ID are required');
  }
  const user = await prisma.user.findFirst({
    where: {
      resetToken: token,
      resetTokenExpiry: {
        gte: new Date()
      }
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      organizationId: true,
      roleId: true,
      seatType: true, // Include seat type in response
      role: {
        select: {
          name: true
        }
      }
    }
  });
  if (!user) {
    return responseHandler.badRequest(res, 'Invalid or expired invitation token');
  }

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId }
  });

  if (!organization) {
    return responseHandler.notFound(res, 'Organization not found');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      organizationId,
      isActive: true,
      emailVerified: true,
      resetToken: null, // Clear the invitation token
      resetTokenExpiry: null
    }
  });

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    organizationId: user.organizationId || undefined,
    roleId: user.roleId,
    roleName: user.role.name
  };

  const tokens = jwtService.generateTokenPair(tokenPayload);

  responseHandler.success(res, 'Successfully joined organization', {
    user,
    tokens,
    organization
  });
});

// New endpoint to get seat usage information
const getOrganizationSeatUsage = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { organizationId } = req.user!;

  // Get organization subscription with seat subscriptions
  const orgSubscription = await prisma.organizationSubscription.findFirst({
    where: { 
      organizationId,
      status: 'ACTIVE'
    },
    include: {
      seatSubscriptions: true
    }
  });

  if (!orgSubscription) {
    return responseHandler.success(res, 'No active subscription found', {
      seatUsage: {
        advanced: { total: 0, used: 0, available: 0 },
        limited: { total: 0, used: 0, available: 0 }
      }
    });
  }

  // Calculate seat usage for each type
  const advancedSeats = orgSubscription.seatSubscriptions
    .filter(sub => sub.seatType === 'ADVANCED')
    .reduce((sum, sub) => sum + sub.quantity, 0);
  
  const limitedSeats = orgSubscription.seatSubscriptions
    .filter(sub => sub.seatType === 'LIMITED')
    .reduce((sum, sub) => sum + sub.quantity, 0);

  // Count used seats
  const advancedUsed = await prisma.user.count({
    where: { organizationId, seatType: 'ADVANCED', isActive: true }
  });

  const limitedUsed = await prisma.user.count({
    where: { organizationId, seatType: 'LIMITED', isActive: true }
  });

  const seatUsage = {
    advanced: {
      total: advancedSeats,
      used: advancedUsed,
      available: Math.max(0, advancedSeats - advancedUsed)
    },
    limited: {
      total: limitedSeats,
      used: limitedUsed,
      available: Math.max(0, limitedSeats - limitedUsed)
    }
  };

  responseHandler.success(res, 'Seat usage retrieved successfully', { seatUsage });
});

export {
  getAllOrganizations,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  toggleOrganizationStatus,
  assignUsersToOrganization,
  getOrganizationMembers,
  updateOrganizationMemberRole,
  removeOrganizationMember,
  getOrganizationRoles,
  updateOrganizationProfile,
  getOrganizationProfile,
  sendOrganizationInvitation,
  acceptOrganizationInvitation,
  getOrganizationSeatUsage // New export
};