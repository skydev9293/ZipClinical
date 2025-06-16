import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { jwtService } from '../utils/jwt';
import { emailService, sendPasswordResetEmail, sendVerificationEmail } from '../utils/email';
import { MESSAGES, BCRYPT_SALT_ROUNDS } from '../constants';

const prisma = new PrismaClient();

interface SignupRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  companyName: string;
  companyDescription?: string;
}

interface SigninRequest {
  email: string;
  password: string;
}

interface VerifyEmailRequest {
  token: string;
}

interface ResendVerificationRequest {
  email: string;
}

interface ForgotPasswordRequest {
  email: string;
}

interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

interface RefreshTokenRequest {
  refreshToken: string;
}

const signup = catchAsync(async (req: Request<{}, {}, SignupRequest>, res: Response): Promise<void> => {
  const {
    email,
    password,
    firstName,
    lastName,
    companyName,
    companyDescription
  } = req.body;

  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    return responseHandler.badRequest(res, 'User with this email already exists');
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const ownerRole = await prisma.role.findUnique({
    where: { name: 'owner' }
  });

  if (!ownerRole) {
    return responseHandler.error(res, 'Owner role not found. Please seed the database.');
  }

  const verificationToken = jwtService.generateVerificationToken();
  const verificationExpiry = jwtService.getTokenExpiry('24h');

  const result = await prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: {
        name: companyName,
        description: companyDescription
      }
    });

    const user = await tx.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        companyId: company.id,
        roleId: ownerRole.id
        // verificationToken,
        // verificationTokenExpiry: verificationExpiry
      },
      include: {
        company: true,
        role: true
      }
    });

    // await tx.token.create({
    //   data: {
    //     email,
    //     token: verificationToken,
    //     type: 'EMAIL_VERIFICATION'
    //   }
    // });

    return { user, company };
  });

  // await sendVerificationEmail(
  //   email,
  //   firstName,
  //   verificationToken
  // );

  const userResponse = {
    id: result.user.id,
    email: result.user.email,
    firstName: result.user.firstName,
    lastName: result.user.lastName,
    emailVerified: result.user.emailVerified,
    company: result.user.company,
    role: result.user.role
  };

  // responseHandler.created(res, 'Account created successfully. Please check your email to verify your account.', { user: userResponse });
  responseHandler.created(res, 'Account created successfully.', { user: userResponse });

});

const signin = catchAsync(async (req: Request<{}, {}, SigninRequest>, res: Response): Promise<void> => {
  const { email, password } = req.body;
  console.log(req.body);
  if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASS) {
    const adminUser = await prisma.user.findFirst({
      where: { email }
    });

    if (!adminUser) {
      return responseHandler.unauthorized(res, 'Invalid email or password');
    }

    const adminToken = {
      userId: adminUser.id,
      email: adminUser.email,
    };
    const tokens = jwtService.generateTokenPair(adminToken);


    return responseHandler.success(res, 'Admin signed in successfully', {
      user: adminUser,
      tokens: tokens
    });
  }

  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      company: true,
      role: true
    }
  });

  if (!user) {
    return responseHandler.unauthorized(res, 'Invalid email or password');
  }

  if (!user.isActive) {
    return responseHandler.unauthorized(res, 'Account has been deactivated');
  }

  const isValidPassword = await bcrypt.compare(password, user.password!);
  if (!isValidPassword) {
    return responseHandler.unauthorized(res, 'Invalid email or password');
  }

  // if (!user.emailVerified) {
  //   return responseHandler.unauthorized(res, 'Please verify your email before signing in');
  // }

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    companyId: user.companyId,
    roleId: user.roleId,
    roleName: user.role.name
  };

  const tokens = jwtService.generateTokenPair(tokenPayload);

  const { password: _, verificationToken, resetToken, ...userResponse } = user;

  responseHandler.success(res, 'Signed in successfully', {
    user: userResponse,
    tokens
  });
});

const verifyEmail = catchAsync(async (req: Request<{}, {}, VerifyEmailRequest>, res: Response): Promise<void> => {
  const { token } = req.body;

  const tokenRecord = await prisma.token.findUnique({
    where: { token }
  });

  if (!tokenRecord || tokenRecord.used || tokenRecord.type !== 'EMAIL_VERIFICATION') {
    return responseHandler.badRequest(res, 'Invalid or expired verification token');
  }

  const user = await prisma.user.findFirst({
    where: {
      email: tokenRecord.email,
      verificationToken: token,
      verificationTokenExpiry: {
        gte: new Date()
      }
    },
    include: {
      company: true
    }
  });

  if (!user) {
    return responseHandler.badRequest(res, 'Invalid or expired verification token');
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationToken: null,
        verificationTokenExpiry: null
      }
    });

    await tx.token.update({
      where: { id: tokenRecord.id },
      data: { used: true }
    });
  });

  await emailService.sendWelcomeEmail(
    user.email,
    user.firstName,
    user.company.name
  );

  responseHandler.success(res, 'Email verified successfully');
});

const resendVerification = catchAsync(async (req: Request<{}, {}, ResendVerificationRequest>, res: Response): Promise<void> => {
  const { email } = req.body;

  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  if (user.emailVerified) {
    return responseHandler.badRequest(res, 'Email is already verified');
  }

  const verificationToken = jwtService.generateVerificationToken();
  const verificationExpiry = jwtService.getTokenExpiry('24h');

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        verificationToken,
        verificationTokenExpiry: verificationExpiry
      }
    });

    await tx.token.create({
      data: {
        email,
        token: verificationToken,
        type: 'EMAIL_VERIFICATION'
      }
    });
  });

  await sendVerificationEmail(
    email,
    user.firstName,
    verificationToken
  );

  responseHandler.success(res, 'Verification email sent successfully');
});

const forgotPassword = catchAsync(async (req: Request<{}, {}, ForgotPasswordRequest>, res: Response): Promise<void> => {
  const { email } = req.body;

  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    return responseHandler.success(res, 'If an account with that email exists, we have sent a password reset link.');
  }

  const resetToken = jwtService.generateResetToken();
  const resetExpiry = jwtService.getTokenExpiry('1h');

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpiry: resetExpiry
      }
    });

    await tx.token.create({
      data: {
        email,
        token: resetToken,
        type: 'PASSWORD_RESET'
      }
    });
  });

  await sendPasswordResetEmail(
    email,
    user.firstName,
    resetToken
  );

  responseHandler.success(res, 'If an account with that email exists, we have sent a password reset link.');
});

const resetPassword = catchAsync(async (req: Request<{}, {}, ResetPasswordRequest>, res: Response): Promise<void> => {
  const { token, newPassword } = req.body;

  const tokenRecord = await prisma.token.findUnique({
    where: { token }
  });

  if (!tokenRecord || tokenRecord.used || tokenRecord.type !== 'PASSWORD_RESET') {
    return responseHandler.badRequest(res, 'Invalid or expired reset token');
  }

  const user = await prisma.user.findFirst({
    where: {
      email: tokenRecord.email,
      resetToken: token,
      resetTokenExpiry: {
        gte: new Date()
      }
    }
  });

  if (!user) {
    return responseHandler.badRequest(res, 'Invalid or expired reset token');
  }

  const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null
      }
    });

    await tx.token.update({
      where: { id: tokenRecord.id },
      data: { used: true }
    });
  });

  responseHandler.success(res, MESSAGES.SUCCESS.PASSWORD_RESET);
});

const refreshToken = catchAsync(async (req: Request<{}, {}, RefreshTokenRequest>, res: Response): Promise<void> => {
  const { refreshToken: token } = req.body;

  if (!token) {
    return responseHandler.unauthorized(res, 'Refresh token is required');
  }

  const decoded = jwtService.verifyRefreshToken(token);

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    include: {
      company: true,
      role: true
    }
  });

  if (!user || !user.isActive) {
    return responseHandler.unauthorized(res, 'Invalid refresh token');
  }

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    companyId: user.companyId,
    roleId: user.roleId,
    roleName: user.role.name
  };

  const tokens = jwtService.generateTokenPair(tokenPayload);

  responseHandler.success(res, 'Tokens refreshed successfully', { tokens });
});

const getCurrentUser = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      avatar: true,
      emailVerified: true,
      isActive: true,
      isAdmin: true,
      createdAt: true,
      company: true,
      role: true
    }
  });

  if (!user) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  responseHandler.success(res, 'Current user retrieved successfully', { user });
});

const signout = catchAsync(async (req: Request, res: Response): Promise<void> => {
  responseHandler.success(res, 'Signed out successfully');
});

export {
  signup,
  signin,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  refreshToken,
  getCurrentUser,
  signout
};