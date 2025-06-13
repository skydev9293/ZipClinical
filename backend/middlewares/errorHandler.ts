// middlewares/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ApiResponse } from '../types/auth';

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Create error for different scenarios
export const createError = {
  badRequest: (message: string) => new AppError(message, 400),
  unauthorized: (message: string) => new AppError(message, 401),
  forbidden: (message: string) => new AppError(message, 403),
  notFound: (message: string) => new AppError(message, 404),
  conflict: (message: string) => new AppError(message, 409),
  tooManyRequests: (message: string) => new AppError(message, 429),
  internal: (message: string) => new AppError(message, 500),
};

// Handle Prisma errors
const handlePrismaError = (error: Prisma.PrismaClientKnownRequestError): AppError => {
  switch (error.code) {
    case 'P2002':
      // Unique constraint violation
      const field = error.meta?.target as string[] | undefined;
      const fieldName = field?.[0] || 'field';
      return createError.conflict(`${fieldName} already exists`);
    
    case 'P2025':
      // Record not found
      return createError.notFound('Record not found');
    
    case 'P2003':
      // Foreign key constraint violation
      return createError.badRequest('Invalid reference to related record');
    
    case 'P2014':
      // Required relation violation
      return createError.badRequest('Required relation is missing');
    
    default:
      return createError.internal('Database operation failed');
  }
};

// Handle JWT errors
const handleJWTError = (): AppError => {
  return createError.unauthorized('Invalid token');
};

const handleJWTExpiredError = (): AppError => {
  return createError.unauthorized('Token has expired');
};

// Handle validation errors
const handleValidationError = (error: any): AppError => {
  const message = error.message || 'Validation failed';
  return createError.badRequest(message);
};

// Development error response
const sendErrorDev = (err: AppError, res: Response): void => {
  res.status(err.statusCode).json({
    success: false,
    message: err.message,
    error: err,
    stack: err.stack,
  } as ApiResponse);
};

// Production error response
const sendErrorProd = (err: AppError, res: Response): void => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    } as ApiResponse);
  } else {
    // Programming or other unknown error: don't leak error details
    console.error('ERROR 💥', err);

    res.status(500).json({
      success: false,
      message: 'Something went wrong!',
    } as ApiResponse);
  }
};

// Global error handling middleware
export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  err.statusCode = err.statusCode || 500;

  let error = { ...err };
  error.message = err.message;

  // Handle different types of errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    error = handlePrismaError(err);
  } else if (err.name === 'JsonWebTokenError') {
    error = handleJWTError();
  } else if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError();
  } else if (err.name === 'ValidationError') {
    error = handleValidationError(err);
  }

  // Send error response based on environment
  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, res);
  } else {
    sendErrorProd(error, res);
  }
};

// Async error wrapper
export const catchAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
};

// Handle unhandled routes
export const handleNotFound = (req: Request, res: Response, next: NextFunction): void => {
  const err = createError.notFound(`Route ${req.originalUrl} not found`);
  next(err);
};