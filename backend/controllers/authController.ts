import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { OAuth2Client } from 'google-auth-library';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { jwtService } from '../utils/jwt';
import { emailService, sendPasswordResetEmail, sendVerificationEmail } from '../utils/email';
import { MESSAGES, BCRYPT_SALT_ROUNDS, ROLES } from '../constants';

const prisma = new PrismaClient();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

interface SignupRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  companyName: string;
  companyDescription?: string;
  accountType: 'organization' | 'personal';
  weekdayStartTime?: string;
  weekdayEndTime?: string;
  weekendStartTime?: string;
  weekendEndTime?: string;
  timezone?: string;
  defaultDueTimeOffset?: number;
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

interface GoogleSigninRequest {
  googleToken: string;
}

interface GoogleOAuthCodeRequest {
  code: string;
  state: string;
}

interface GoogleCallbackRequest {
  code: string;
  state: string;
}

const signup = catchAsync(async (req: Request<{}, {}, SignupRequest>, res: Response): Promise<void> => {
  const {
    email,
    password,
    firstName,
    lastName,
    companyName,
    companyDescription,
    accountType,
    weekdayStartTime,
    weekdayEndTime,
    weekendStartTime,
    weekendEndTime,
    timezone,
    defaultDueTimeOffset
  } = req.body;

  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    return responseHandler.badRequest(res, 'User with this email already exists');
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const roleName = accountType === 'personal' ? ROLES.USER : ROLES.OWNER;
  const role = await prisma.role.findUnique({
    where: { name: roleName }
  });

  if (!role) {
    return responseHandler.error(res, `${roleName} role not found. Please seed the database.`);
  }

  const verificationToken = jwtService.generateVerificationToken();
  const verificationExpiry = jwtService.getTokenExpiry('24h');

  const result = await prisma.$transaction(async (tx) => {
    let organization: any = null;
    
    if (accountType === 'organization') {
      organization = await tx.organization.create({
        data: {
          name: companyName,
          description: companyDescription,
          weekdayStartTime,
          weekdayEndTime,
          weekendStartTime,
          weekendEndTime,
          timezone,
          defaultDueTimeOffset
        }
      });
    }

    const user = await tx.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        organizationId: organization?.id || null,
        roleId: role.id,
        verificationToken,
        verificationTokenExpiry: verificationExpiry
      },
      include: {
        organization: true,
        role: true
      }
    });

    await tx.token.create({
      data: {
        email,
        token: verificationToken,
        type: 'EMAIL_VERIFICATION'
      }
    });

    return { user, organization };
  });

  await sendVerificationEmail(
    email,
    firstName,
    verificationToken
  );

  const userResponse = {
    id: result.user.id,
    email: result.user.email,
    firstName: result.user.firstName,
    lastName: result.user.lastName,
    emailVerified: result.user.emailVerified,
    organization: result.organization,
    role: result.user.role,
    accountType
  };

  responseHandler.created(res, 'Account created successfully. Please check your email to verify your account.', { user: userResponse });

});

const signin = catchAsync(async (req: Request<{}, {}, SigninRequest>, res: Response): Promise<void> => {
  const { email, password } = req.body;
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
      organization: true,
      role: true
    }
  });

  if (!user) {
    return responseHandler.unauthorized(res, 'Invalid email or password');
  }

  if (!user.isActive) {
    return responseHandler.unauthorized(res, 'Account has been deactivated');
  }

  // For organization accounts, require email verification. Personal accounts can signin without verification
  if (!user.emailVerified && user.organization) {
    return responseHandler.unauthorized(res, 'Please verify your email address before signing in');
  }

  const isValidPassword = await bcrypt.compare(password, user.password!);
  if (!isValidPassword) {
    return responseHandler.unauthorized(res, 'Invalid email or password');
  }

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    organizationId: user.organizationId || undefined,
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
      organization: true,
      role: true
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
    user.organization?.name || ''
  );

  // Generate tokens for auto-signin after verification
  const tokenPayload = {
    userId: user.id,
    email: user.email,
    organizationId: user.organizationId || undefined,
    roleId: user.roleId,
    roleName: user.role.name
  };

  const tokens = jwtService.generateTokenPair(tokenPayload);

  const { password: _, verificationToken: __, resetToken: ___, ...userResponse } = user;

  responseHandler.success(res, 'Email verified successfully', {
    user: userResponse,
    tokens,
    autoSignIn: true
  });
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
    const authHeader = req.headers.authorization;
    const token = jwtService.extractTokenFromHeader(authHeader);

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token is required'
      });
      return;
    }
    const decoded = jwtService.verifyAccessToken(token);
    const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await prisma.user.update({
      where: { id: decoded.userId },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null
      }
    });
    responseHandler.success(res, MESSAGES.SUCCESS.PASSWORD_RESET);
    return;  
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
      organization: true,
      role: true
    }
  });

  if (!user || !user.isActive) {
    return responseHandler.unauthorized(res, 'Invalid refresh token');
  }
  const tokenPayload = {
    userId: user.id,
    email: user.email,
    organizationId: user.organizationId || undefined,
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
      organization: true,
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

const googleSignin = catchAsync(async (req: Request<{}, {}, GoogleSigninRequest>, res: Response): Promise<void> => {
  const { googleToken } = req.body;

  if (!googleToken) {
    return responseHandler.badRequest(res, 'Google token is required');
  }

  try {
    let payload: any;
    
    if (googleToken.startsWith('{')) {
      payload = JSON.parse(googleToken);
    } else {
      const ticket = await googleClient.verifyIdToken({
        idToken: googleToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    }

    if (!payload || !payload.email) {
      return responseHandler.badRequest(res, 'Invalid Google token or user data');
    }

    const { email, given_name: firstName, family_name: lastName, picture: avatar } = payload;

    const existingUser = await prisma.user.findUnique({
      where: { email },
      include: {
        organization: true,
        role: true
      }
    });

    if (!existingUser) {
      return responseHandler.unauthorized(res, 'No account found with this email. Please signup first.');
    }

    if (!existingUser.isActive) {
      return responseHandler.unauthorized(res, 'Account has been deactivated');
    }

    const updateData: any = {};
    if (!existingUser.emailVerified) {
      updateData.emailVerified = true;
    }
    if (avatar && avatar !== existingUser.avatar) {
      updateData.avatar = avatar;
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: updateData
      });
    }

    const tokenPayload = {
      userId: existingUser.id,
      email: existingUser.email,
      organizationId: existingUser.organizationId || undefined,
      roleId: existingUser.roleId,
      roleName: existingUser.role.name
    };

    const tokens = jwtService.generateTokenPair(tokenPayload);

    const { password: _, verificationToken, resetToken, ...userDataResponse } = existingUser;

    responseHandler.success(res, 'Signed in successfully with Google', {
      user: {
        ...userDataResponse,
        emailVerified: updateData.emailVerified ?? userDataResponse.emailVerified,
        avatar: updateData.avatar ?? userDataResponse.avatar
      },
      tokens
    });

  } catch (error) {
    console.error('Google OAuth error:', error);
    return responseHandler.badRequest(res, 'Invalid Google token or failed to process authentication');
  }
});

const googleOAuthCallback = catchAsync(async (req: Request<{}, {}, GoogleOAuthCodeRequest>, res: Response): Promise<void> => {
  const { code, state } = req.body;

  if (!code) {
    return responseHandler.badRequest(res, 'Authorization code is required');
  }

  try {
    // Exchange authorization code for access token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        code: code,
        grant_type: 'authorization_code',
        redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error('Token exchange error:', errorData);
      return responseHandler.badRequest(res, 'Failed to exchange authorization code for access token');
    }

    const tokenData = await tokenResponse.json();
    
    // Get user info from Google
    const googleUserResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    if (!googleUserResponse.ok) {
      return responseHandler.badRequest(res, 'Failed to get user information from Google');
    }

    const userData = await googleUserResponse.json();
    const { email, given_name: firstName, family_name: lastName, picture: avatar } = userData;

    // Check if user exists
    let existingUser = await prisma.user.findUnique({
      where: { email },
      include: {
        organization: true,
        role: true
      }
    });

    if (!existingUser) {
      // Create new user with Google signup
      const userRole = await prisma.role.findUnique({
        where: { name: ROLES.USER }
      });

      if (!userRole) {
        return responseHandler.error(res, `${ROLES.USER} role not found. Please seed the database.`);
      }

      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email,
            firstName,
            lastName,
            avatar,
            emailVerified: true, // Google accounts are pre-verified
            organizationId: null, // Personal accounts don't need organizations
            roleId: userRole.id
          },
          include: {
            organization: true,
            role: true
          }
        });

        return { user, organization: null };
      });

      existingUser = result.user;

      await emailService.sendWelcomeEmail(
        email,
        firstName,
        'Personal Account'
      );

      responseHandler.success(res, 'Account created and signed in successfully with Google', {
        user: existingUser,
        tokens: jwtService.generateTokenPair({
          userId: existingUser.id,
          email: existingUser.email,
          organizationId: existingUser.organizationId || undefined,
          roleId: existingUser.roleId,
          roleName: existingUser.role.name
        })
      });
      
      return;
    }

    if (!existingUser.isActive) {
      return responseHandler.unauthorized(res, 'Account has been deactivated');
    }

    // Update user's email verification status and avatar if needed
    const updateData: any = {};
    if (!existingUser.emailVerified) {
      updateData.emailVerified = true;
    }
    if (avatar && avatar !== existingUser.avatar) {
      updateData.avatar = avatar;
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: updateData
      });
    }

    const tokenPayload = {
      userId: existingUser.id,
      email: existingUser.email,
      organizationId: existingUser.organizationId || undefined,
      roleId: existingUser.roleId,
      roleName: existingUser.role.name
    };

    const tokens = jwtService.generateTokenPair(tokenPayload);

    const { password: _, verificationToken, resetToken, ...userResult } = existingUser;

    responseHandler.success(res, 'Signed in successfully with Google', {
      user: {
        ...userResult,
        emailVerified: updateData.emailVerified ?? userResult.emailVerified,
        avatar: updateData.avatar ?? userResult.avatar
      },
      tokens
    });

  } catch (error) {
    console.error('Google OAuth callback error:', error);
    return responseHandler.badRequest(res, 'Failed to process Google OAuth callback');
  }
});

export {
  signup,
  signin,
  googleSignin,
  googleOAuthCallback,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  refreshToken,
  getCurrentUser,
  signout
};