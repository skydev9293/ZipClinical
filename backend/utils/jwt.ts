import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { JWTPayload, TokenPair } from '../types/auth';

import type { Secret } from 'jsonwebtoken';

const JWT_SECRET: Secret = process.env.JWT_SECRET!;
const REFRESH_SECRET: Secret = process.env.REFRESH_SECRET!;

class JWTService {
  generateAccessToken(payload: JWTPayload): string {
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: 7 * 24 * 60 * 60,
    });
  }

  generateRefreshToken(payload: JWTPayload): string {
    return jwt.sign(payload, REFRESH_SECRET, {
      expiresIn: 7 * 24 * 60 * 60,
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
      expiresIn: 7* 24 * 60 * 60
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
    } else if (expiresIn.includes('s')) {
      const seconds = parseInt(expiresIn.replace('s', ''));
      expiry.setSeconds(expiry.getSeconds() + seconds);
    }
    
    return expiry;
  }

  // Helper method to decode token without verification (useful for getting expiry info)
  decodeToken(token: string): any {
    try {
      return jwt.decode(token);
    } catch (error) {
      throw new Error('Invalid token format');
    }
  }

  // Check if token is expired without throwing
  isTokenExpired(token: string): boolean {
    try {
      const decoded = jwt.decode(token) as any;
      if (!decoded || !decoded.exp) return true;
      
      const currentTime = Math.floor(Date.now() / 1000);
      return decoded.exp < currentTime;
    } catch (error) {
      return true;
    }
  }
}

export const jwtService = new JWTService();