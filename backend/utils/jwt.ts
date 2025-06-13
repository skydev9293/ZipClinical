import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { JWTPayload, TokenPair } from '../types/auth';

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
const REFRESH_SECRET = process.env.REFRESH_SECRET!;
const REFRESH_EXPIRE = process.env.REFRESH_EXPIRE || '30d';

class JWTService {
  generateAccessToken(payload: JWTPayload): string {
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });
  }

  generateRefreshToken(payload: JWTPayload): string {
    return jwt.sign(payload, REFRESH_SECRET, {
      expiresIn: REFRESH_EXPIRE,
    });
  }

  verifyAccessToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, JWT_SECRET) as JWTPayload;
    } catch (error) {
      throw new Error('Invalid or expired access token');
    }
  }

  verifyRefreshToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, REFRESH_SECRET) as JWTPayload;
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }
  }

  generateTokenPair(payload: JWTPayload): TokenPair {
    const accessToken = this.generateAccessToken(payload);
    const refreshToken = this.generateRefreshToken(payload);
    
    return {
      accessToken,
      refreshToken,
      expiresIn: JWT_EXPIRE,
    };
  }

  generateRandomToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  generateVerificationToken(): string {
    return this.generateRandomToken(32);
  }

  generateResetToken(): string {
    return this.generateRandomToken(32);
  }

  generateInvitationToken(): string {
    return this.generateRandomToken(32);
  }

  extractTokenFromHeader(authHeader?: string): string | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.substring(7);
  }

  getTokenExpiry(expiresIn: string): Date {
    const now = new Date();
    const expiry = new Date(now);
    
    if (expiresIn.includes('h')) {
      const hours = parseInt(expiresIn.replace('h', ''));
      expiry.setHours(expiry.getHours() + hours);
    } else if (expiresIn.includes('d')) {
      const days = parseInt(expiresIn.replace('d', ''));
      expiry.setDate(expiry.getDate() + days);
    } else if (expiresIn.includes('m')) {
      const minutes = parseInt(expiresIn.replace('m', ''));
      expiry.setMinutes(expiry.getMinutes() + minutes);
    }
    
    return expiry;
  }
}

export const jwtService = new JWTService();