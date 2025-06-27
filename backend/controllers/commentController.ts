import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';

const prisma = new PrismaClient();

interface CreateCommentRequest {
  description: string;
  fileUrl?: string;
  taskId: string;
}

interface UpdateCommentRequest {
  description?: string;
  fileUrl?: string;
}

interface GetCommentsQuery {
  taskId?: string;
  userId?: string;
  page?: string;
  limit?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

export const getComments = catchAsync(async (req: Request<{}, {}, {}, GetCommentsQuery>, res: Response): Promise<void> => {
  const {
    taskId,
    userId,
    search,
    page = '1',
    limit = '10',
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const where: any = {};
  
  if (taskId) where.taskId = taskId;
  if (userId) where.createdById = userId;

  if (search) {
    const searchTerm = search.trim();
    where.OR = [
      {
        description: {
          contains: searchTerm,
          mode: 'insensitive'
        }
      },
      {
        createdBy: {
          OR: [
            {
              firstName: {
                contains: searchTerm,
                mode: 'insensitive'
              }
            },
            {
              lastName: {
                contains: searchTerm,
                mode: 'insensitive'
              }
            },
            {
              email: {
                contains: searchTerm,
                mode: 'insensitive'
              }
            }
          ]
        }
      },
      {
        task: {
          patientName: {
            contains: searchTerm,
            mode: 'insensitive'
          }
        }
      }
    ];
  }

  const totalComments = await prisma.comment.count({ where });

  const comments = await prisma.comment.findMany({
    where,
    skip,
    take: limitNum,
    orderBy: { [sortBy]: sortOrder },
    include: {
      createdBy: {
        select: { id: true, firstName: true, lastName: true, email: true, avatar: true }
      },
      task: {
        select: { id: true, patientName: true }
      }
    }
  });

  const totalPages = Math.ceil(totalComments / limitNum);

  responseHandler.success(res, 'Comments retrieved successfully', {
    comments,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalComments,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrev: pageNum > 1
    }
  });
});

// Get single comment by ID
export const getComment = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const comment = await prisma.comment.findUnique({
    where: { id },
    include: {
      createdBy: {
        select: { id: true, firstName: true, lastName: true, email: true, avatar: true }
      },
      task: {
        select: { 
          id: true, 
          patientName: true,
          assignedTo: {
            select: { id: true, firstName: true, lastName: true, email: true }
          },
          assignedBy: {
            select: { id: true, firstName: true, lastName: true, email: true }
          }
        }
      }
    }
  });

  if (!comment) {
    return responseHandler.notFound(res, 'Comment not found');
  }

  responseHandler.success(res, 'Comment retrieved successfully', { comment });
});

// Create new comment
export const createComment = catchAsync(async (req: Request<{}, {}, CreateCommentRequest>, res: Response): Promise<void> => {
  const { description, fileUrl, taskId } = req.body;
  const createdById = req.user!.userId;

  if (!description) {
    return responseHandler.badRequest(res, 'Comment description is required');
  }

  if (!taskId) {
    return responseHandler.badRequest(res, 'Task ID is required');
  }

  // Check if task exists
  const task = await prisma.task.findUnique({
    where: { id: taskId }
  });

  if (!task) {
    return responseHandler.notFound(res, 'Task not found');
  }

  const comment = await prisma.comment.create({
    data: {
      description,
      fileUrl,
      taskId,
      createdById
    },
    include: {
      createdBy: {
        select: { id: true, firstName: true, lastName: true, email: true, avatar: true }
      },
      task: {
        select: { id: true, patientName: true }
      }
    }
  });

  responseHandler.success(res, 'Comment created successfully', { comment }, 201);
});

// Update comment
export const updateComment = catchAsync(async (req: Request<{ id: string }, {}, UpdateCommentRequest>, res: Response): Promise<void> => {
  const { id } = req.params;
  const { description, fileUrl } = req.body;
  const userId = req.user!.userId;

  // Check if comment exists
  const existingComment = await prisma.comment.findUnique({
    where: { id }
  });

  if (!existingComment) {
    return responseHandler.notFound(res, 'Comment not found');
  }

  // Check if user is the creator of the comment
  if (existingComment.createdById !== userId) {
    return responseHandler.forbidden(res, 'You can only edit your own comments');
  }

  const updatedComment = await prisma.comment.update({
    where: { id },
    data: {
      ...(description !== undefined && { description }),
      ...(fileUrl !== undefined && { fileUrl })
    },
    include: {
      createdBy: {
        select: { id: true, firstName: true, lastName: true, email: true, avatar: true }
      },
      task: {
        select: { id: true, patientName: true }
      }
    }
  });

  responseHandler.success(res, 'Comment updated successfully', { comment: updatedComment });
});

// Delete comment
export const deleteComment = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const userId = req.user!.userId;

  // Check if comment exists
  const existingComment = await prisma.comment.findUnique({
    where: { id }
  });

  if (!existingComment) {
    return responseHandler.notFound(res, 'Comment not found');
  }

  // Check if user is the creator of the comment or has admin privileges
  if (existingComment.createdById !== userId && !req.user!.isAdmin) {
    return responseHandler.forbidden(res, 'You can only delete your own comments');
  }

  await prisma.comment.delete({
    where: { id }
  });

  responseHandler.success(res, 'Comment deleted successfully');
});

// Get comments by task ID (alternative endpoint for task-specific comments)
export const getCommentsByTask = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { taskId } = req.params;
  const { page = '1', limit = '20' } = req.query;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  // Check if task exists
  const task = await prisma.task.findUnique({
    where: { id: taskId }
  });

  if (!task) {
    return responseHandler.notFound(res, 'Task not found');
  }

  const totalComments = await prisma.comment.count({
    where: { taskId }
  });

  const comments = await prisma.comment.findMany({
    where: { taskId },
    skip,
    take: limitNum,
    orderBy: { createdAt: 'desc' },
    include: {
      createdBy: {
        select: { id: true, firstName: true, lastName: true, email: true, avatar: true }
      }
    }
  });

  const totalPages = Math.ceil(totalComments / limitNum);

  responseHandler.success(res, 'Task comments retrieved successfully', {
    comments,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalComments,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrev: pageNum > 1
    }
  });
});

// Get comments by user ID
export const getCommentsByUser = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.params;
  const { page = '1', limit = '20' } = req.query;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  // Check if user exists
  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user) {
    return responseHandler.notFound(res, 'User not found');
  }

  const totalComments = await prisma.comment.count({
    where: { createdById: userId }
  });

  const comments = await prisma.comment.findMany({
    where: { createdById: userId },
    skip,
    take: limitNum,
    orderBy: { createdAt: 'desc' },
    include: {
      task: {
        select: { id: true, patientName: true }
      }
    }
  });

  const totalPages = Math.ceil(totalComments / limitNum);

  responseHandler.success(res, 'User comments retrieved successfully', {
    comments,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalComments,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrev: pageNum > 1
    }
  });
}); 