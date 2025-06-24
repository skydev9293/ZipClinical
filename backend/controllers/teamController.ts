import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { jwtService } from '../utils/jwt';
import { sendVerificationEmail, emailService } from '../utils/email';
import { MESSAGES, BCRYPT_SALT_ROUNDS } from '../constants';
import {
  TeamInvitationRequest,
  AcceptInvitationRequest,
  UpdateMemberRoleRequest,
  JWTPayload
} from '../types/auth';

const prisma = new PrismaClient();

const inviteTeamMember = catchAsync(async (req: Request<{}, {}, TeamInvitationRequest>, res: Response): Promise<void> => {
  const { email, roleId } = req.body;
  const inviterId = req.user!.userId;

  const inviter = await prisma.user.findUnique({
    where: { id: inviterId },
    include: {
      company: true,
      role: true
    }
  });

  if (!inviter) {
    return responseHandler.notFound(res, 'Inviter not found');
  }

  if (inviter.role.name !== 'owner' && !inviter.isAdmin) {
    return responseHandler.forbidden(res, 'You do not have permission to invite team members');
  }

  const existingUser = await prisma.user.findFirst({
    where: {
      email,
      companyId: inviter.companyId
    }
  });

  if (existingUser) {
    return responseHandler.badRequest(res, 'User is already a member of this company');
  }

  const existingInvitation = await prisma.token.findFirst({
    where: {
      email,
      type: 'TEAM_INVITATION',
      used: false
    }
  });

  if (existingInvitation) {
    return responseHandler.badRequest(res, 'An invitation has already been sent to this email');
  }

  const role = await prisma.role.findUnique({
    where: { id: roleId }
  });

  if (!role) {
    return responseHandler.badRequest(res, 'Invalid role specified');
  }

  if (role.name === 'owner' && inviter.role.name !== 'owner') {
    return responseHandler.forbidden(res, 'Only owners can invite other owners');
  }

  const invitationToken = jwtService.generateInvitationToken();

  await prisma.token.create({
    data: {
      email,
      token: invitationToken,
      type: 'TEAM_INVITATION'
    }
  });

  await sendVerificationEmail(
    email,
    `${inviter.firstName} ${inviter.lastName}`,
    invitationToken
  );

  responseHandler.created(res, 'Team invitation sent successfully', {
    email,
    role: role.displayName,
    invitedBy: `${inviter.firstName} ${inviter.lastName}`
  });
});

const acceptInvitation = catchAsync(async (req: Request<{}, {}, AcceptInvitationRequest>, res: Response): Promise<void> => {
  const { token, firstName, lastName, password } = req.body;

  const tokenRecord = await prisma.token.findUnique({
    where: { token }
  });

  if (!tokenRecord || tokenRecord.used || tokenRecord.type !== 'TEAM_INVITATION') {
    return responseHandler.badRequest(res, 'Invalid or expired invitation token');
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  if (tokenRecord.createdAt < sevenDaysAgo) {
    return responseHandler.badRequest(res, 'Invitation has expired');
  }

  const email = tokenRecord.email;

  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    return responseHandler.badRequest(res, 'User with this email already exists');
  }

  const developerRole = await prisma.role.findUnique({
    where: { name: 'developer' }
  });

  if (!developerRole) {
    return responseHandler.internalError(res, 'Developer role not found. Please seed the database.');
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const inviterUser = await prisma.user.findFirst({
    where: {
      NOT: { email }
    },
    include: { company: true }
  });

  if (!inviterUser) {
    return responseHandler.badRequest(res, 'Invalid invitation');
  }

  const user = await prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        organizationId: inviterUser.organizationId,
        roleId: developerRole.id,
        emailVerified: true
      },
      include: {
        organization: true,
        role: true
      }
    });

    await tx.token.update({
      where: { id: tokenRecord.id },
      data: { used: true }
    });

    return newUser;
  });

  await emailService.sendWelcomeEmail(
    email,
    firstName,
    user.organization?.name || ''
  );

  const tokenPayload: JWTPayload = {
    userId: user.id,
    email: user.email,
    organizationId: user.organizationId || undefined,
    roleId: user.roleId,
    roleName: user.role.name
  };

  const tokens = jwtService.generateTokenPair(tokenPayload);

  const { password: _, ...userResponse } = user;

  responseHandler.created(res, 'Invitation accepted successfully', {
    user: userResponse,
    tokens
  });
});

const getTeamMembers = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { companyId } = req.user!;

  const teamMembers = await prisma.user.findMany({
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
      emailVerified: true,
      isAdmin: true,
      createdAt: true,
      role: {
        select: {
          id: true,
          name: true,
          displayName: true,
          permissions: true
        }
      }
    },
    orderBy: [
      { role: { name: 'asc' } },
      { firstName: 'asc' }
    ]
  });

  responseHandler.success(res, 'Team members retrieved successfully', { teamMembers });
});

const updateMemberRole = catchAsync(async (req: Request<{ memberId: string }, {}, UpdateMemberRoleRequest>, res: Response): Promise<void> => {
  const { memberId } = req.params;
  const { roleId } = req.body;
  const currentUserId = req.user!.userId;

  const currentUser = await prisma.user.findUnique({
    where: { id: currentUserId },
    include: { role: true }
  });

  if (currentUser?.role.name !== 'owner') {
    return responseHandler.forbidden(res, 'Only owners can change member roles');
  }

  const member = await prisma.user.findUnique({
    where: { id: memberId },
    include: { role: true }
  });

  if (!member || member.companyId !== req.user!.companyId) {
    return responseHandler.notFound(res, 'Team member not found');
  }

  if (member.id === currentUserId) {
    return responseHandler.badRequest(res, 'You cannot change your own role');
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
          displayName: true,
          permissions: true
        }
      }
    }
  });

  responseHandler.success(res, 'Member role updated successfully', { member: updatedMember });
});

const removeMember = catchAsync(async (req: Request<{ memberId: string }>, res: Response): Promise<void> => {
  const { memberId } = req.params;
  const currentUserId = req.user!.userId;

  const currentUser = await prisma.user.findUnique({
    where: { id: currentUserId },
    include: { role: true }
  });

  if (currentUser?.role.name !== 'owner') {
    return responseHandler.forbidden(res, 'Only owners can remove team members');
  }

  const member = await prisma.user.findUnique({
    where: { id: memberId },
    include: { role: true }
  });

  if (!member || member.companyId !== req.user!.companyId) {
    return responseHandler.notFound(res, 'Team member not found');
  }

  if (member.id === currentUserId) {
    return responseHandler.badRequest(res, 'You cannot remove yourself from the team');
  }

  await prisma.user.update({
    where: { id: memberId },
    data: { isActive: false }
  });

  responseHandler.success(res, 'Team member removed successfully');
});

export {
  inviteTeamMember,
  acceptInvitation,
  getTeamMembers,
  updateMemberRole,
  removeMember
};