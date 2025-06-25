import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { jwtService } from '../utils/jwt';
import { ApiResponse } from '../types/auth';

const prisma = new PrismaClient();

export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = jwtService.extractTokenFromHeader(authHeader);

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token is required'
      } as ApiResponse);
      return;
    }
    const decoded = jwtService.verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        role: true,
        company: true
      }
    });

    if (!user || !user.isActive) {
      res.status(401).json({
        success: false,
        message: 'Invalid access token'
      } as ApiResponse);
      return;
    }

    req.user = {
      userId: user.id,
      email: user.email,
      companyId: user.companyId || '',
      organizationId: user.organizationId || undefined,
      roleId: user.roleId,
      roleName: user.role.name,
      isAdmin: user.isAdmin,
      permissions: user.role.permissions as Record<string, boolean>
    };

    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired access token'
    } as ApiResponse);
  }
};

export const authorize = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      } as ApiResponse);
      return;
    }

    if (!allowedRoles.includes(req.user.roleName)) {
      res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      } as ApiResponse);
      return;
    }

    next();
  };
};

export const requireOwner = authorize('owner');