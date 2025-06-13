// utils/response.ts
import { Response } from 'express';
import { ApiResponse, ValidationError } from '../types/auth';

class ResponseHandler {
  success<T = any>(
    res: Response,
    message: string,
    data?: T,
    statusCode: number = 200
  ): void {
    const response: ApiResponse<T> = {
      success: true,
      message,
      ...(data && { data })
    };

    res.status(statusCode).json(response);
  }

  error(
    res: Response,
    message: string,
    statusCode: number = 400,
    errors?: ValidationError[]
  ): void {
    const response: ApiResponse = {
      success: false,
      message,
      ...(errors && { errors })
    };

    res.status(statusCode).json(response);
  }

  created<T = any>(
    res: Response,
    message: string,
    data?: T
  ): void {
    this.success(res, message, data, 201);
  }

  noContent(res: Response): void {
    res.status(204).send();
  }

  badRequest(
    res: Response,
    message: string = 'Bad request',
    errors?: ValidationError[]
  ): void {
    this.error(res, message, 400, errors);
  }

  unauthorized(
    res: Response,
    message: string = 'Unauthorized'
  ): void {
    this.error(res, message, 401);
  }

  forbidden(
    res: Response,
    message: string = 'Forbidden'
  ): void {
    this.error(res, message, 403);
  }

  notFound(
    res: Response,
    message: string = 'Resource not found'
  ): void {
    this.error(res, message, 404);
  }

  conflict(
    res: Response,
    message: string = 'Resource already exists'
  ): void {
    this.error(res, message, 409);
  }

  tooManyRequests(
    res: Response,
    message: string = 'Too many requests'
  ): void {
    this.error(res, message, 429);
  }

  internalError(
    res: Response,
    message: string = 'Internal server error'
  ): void {
    this.error(res, message, 500);
  }

  validationError(
    res: Response,
    message: string = 'Validation failed',
    errors: ValidationError[]
  ): void {
    this.error(res, message, 400, errors);
  }

  paginated<T = any>(
    res: Response,
    message: string,
    data: T[],
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    }
  ): void {
    const response: ApiResponse = {
      success: true,
      message,
      data: {
        items: data,
        pagination
      }
    };

    res.json(response);
  }

  withMeta<T = any>(
    res: Response,
    message: string,
    data: T,
    meta: Record<string, any>,
    statusCode: number = 200
  ): void {
    const response: ApiResponse<T> = {
      success: true,
      message,
      data,
      ...meta
    };

    res.status(statusCode).json(response);
  }
}

export const responseHandler = new ResponseHandler();

export const createResponse = <T = any>(
  success: boolean,
  message: string,
  data?: T,
  errors?: ValidationError[]
): ApiResponse<T> => {
  return {
    success,
    message,
    ...(data && { data }),
    ...(errors && { errors })
  };
};

export const createPagination = (
  page: number,
  limit: number,
  total: number
) => {
  const totalPages = Math.ceil(total / limit);
  const hasNext = page < totalPages;
  const hasPrev = page > 1;

  return {
    page,
    limit,
    total,
    totalPages,
    hasNext,
    hasPrev,
    nextPage: hasNext ? page + 1 : null,
    prevPage: hasPrev ? page - 1 : null
  };
};