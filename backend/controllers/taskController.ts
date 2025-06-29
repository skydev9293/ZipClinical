import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';

const prisma = new PrismaClient();

interface CreateTaskRequest {
  patientName: string;
  patientDob?: string;
  fileUrls?: string[];
  taskTypeId: string;
  assignedToId: string;
  statusId: string;
  dueDate: string;
  taskTagIds?: string[];
  note?: string;
}

interface UpdateTaskRequest {
  patientName?: string;
  patientDob?: string;
  fileUrls?: string[];
  taskTypeId?: string;
  assignedToId?: string;
  statusId?: string;
  dueDate?: string;
  taskTagIds?: string[];
  note?: string;
}

interface CreateCommentRequest {
  description: string;
  fileUrl?: string;
}

interface GetTasksQuery {
  status?: string;
  type?: string;
  assignedTo?: string;
  assignedBy?: string;
  page?: string;
  limit?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  isLab?: string;
}

export const getTasks = catchAsync(async (req: Request<{}, {}, {}, GetTasksQuery>, res: Response): Promise<void> => {
  const {
    status,
    type,
    assignedTo,
    assignedBy,
    search,
    page = '1',
    limit = '10',
    sortBy = 'createdAt',
    sortOrder = 'desc',
    isLab = 'false'
  } = req.query;

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const where: any = {};
  
  if (status) where.statusId = status;
  if (type) where.taskTypeId = type;
  if (assignedTo) where.assignedToId = assignedTo;
  if (assignedBy) where.assignedById = assignedBy;
  
  if (isLab !== undefined) {
    where.taskType = {
      isLab: isLab === 'true'
    };
  }

  if (search) {
    const searchTerm = search.trim();
    where.OR = [
      {
        title: {
          contains: searchTerm,
          mode: 'insensitive'
        }
      },
      {
        description: {
          contains: searchTerm,
          mode: 'insensitive'
        }
      },
      {
        assignedTo: {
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
        assignedBy: {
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
        taskType: {
          name: {
            contains: searchTerm,
            mode: 'insensitive'
          }
        }
      },
      {
        status: {
          name: {
            contains: searchTerm,
            mode: 'insensitive'
          }
        }
      },
      {
        taskTags: {
          some: {
            taskTag: {
              name: {
                contains: searchTerm,
                mode: 'insensitive'
              }
            }
          }
        }
      }
    ];
  }

  const totalTasks = await prisma.task.count({ where });

  const tasks = await prisma.task.findMany({
    where,
    skip,
    take: limitNum,
    orderBy: { [sortBy]: sortOrder },
    include: {
      taskType: {
        select: { id: true, name: true, color: true, isLab: true }
      },
      status: {
        select: { id: true, name: true, color: true }
      },
      assignedBy: {
        select: { id: true, firstName: true, lastName: true, email: true }
      },
      assignedTo: {
        select: { id: true, firstName: true, lastName: true, email: true }
      },
      taskTags: {
        include: {
          taskTag: {
            select: { id: true, name: true, color: true }
          }
        }
      },
      comments: {
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: {
          createdBy: {
            select: { id: true, firstName: true, lastName: true, email: true }
          }
        }
      },
      _count: {
        select: { comments: true }
      }
    }
  });

  const transformedTasks = tasks.map(task => ({
    ...task,
    tags: task.taskTags.map(tt => tt.taskTag),
    taskTags: undefined
  }));

  const totalPages = Math.ceil(totalTasks / limitNum);

  responseHandler.success(res, 'Tasks retrieved successfully', {
    tasks: transformedTasks,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalTasks,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrev: pageNum > 1
    }
  });
});

export const getTask = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      taskType: {
        select: { id: true, name: true, color: true, isLab: true }
      },
      status: {
        select: { id: true, name: true, color: true }
      },
      assignedBy: {
        select: { id: true, firstName: true, lastName: true, email: true }
      },
      assignedTo: {
        select: { id: true, firstName: true, lastName: true, email: true }
      },
      taskTags: {
        include: {
          taskTag: {
            select: { id: true, name: true, color: true }
          }
        }
      },
      comments: {
        orderBy: { createdAt: 'desc' },
        include: {
          createdBy: {
            select: { id: true, firstName: true, lastName: true, email: true }
          }
        }
      }
    }
  });

  if (!task) {
    return responseHandler.notFound(res, 'Task not found');
  }

  const transformedTask = {
    ...task,
    tags: task.taskTags.map(tt => tt.taskTag),
    taskTags: undefined
  };

  responseHandler.success(res, 'Task retrieved successfully', { task: transformedTask });
});

export const createTask = catchAsync(async (req: Request<{}, {}, CreateTaskRequest>, res: Response): Promise<void> => {
  const {
    patientName,
    patientDob,
    fileUrls,
    taskTypeId,
    assignedToId,
    statusId,
    dueDate,
    taskTagIds = [],
    note
  } = req.body;
  
  const assignedById = req.user!.userId;

  if (!patientName || !taskTypeId || !assignedToId || !statusId || !dueDate) {
    return responseHandler.badRequest(res, 'Missing required fields: patientName, taskTypeId, assignedToId, statusId, dueDate');
  }

  const [taskType, assignedTo, status] = await Promise.all([
    prisma.taskType.findUnique({ where: { id: taskTypeId } }),
    prisma.user.findUnique({ where: { id: assignedToId } }),
    prisma.taskStatus.findUnique({ where: { id: statusId } })
  ]);

  if (!taskType) {
    return responseHandler.badRequest(res, 'Invalid task type');
  }
  if (!assignedTo) {
    return responseHandler.badRequest(res, 'Invalid assigned user');
  }
  if (!status) {
    return responseHandler.badRequest(res, 'Invalid task status');
  }

  const task = await prisma.$transaction(async (tx) => {
    const newTask = await tx.task.create({
      data: {
        patientName,
        ...(patientDob && { patientDob: new Date(patientDob) }),
        fileUrls,
        taskTypeId,
        assignedById,
        assignedToId,
        statusId,
        dueDate: new Date(dueDate),
        note
      },
      include: {
        taskType: { select: { id: true, name: true, color: true, isLab: true } },
        status: { select: { id: true, name: true, color: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } }
      }
    });

    if (taskTagIds.length > 0) {
      await tx.taskTaskTag.createMany({
        data: taskTagIds.map(tagId => ({
          taskId: newTask.id,
          taskTagId: tagId
        }))
      });
    }

    return newTask;
  });

  const completeTask = await prisma.task.findUnique({
    where: { id: task.id },
    include: {
      taskType: { select: { id: true, name: true, color: true, isLab: true } },
      status: { select: { id: true, name: true, color: true } },
      assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      taskTags: {
        include: {
          taskTag: { select: { id: true, name: true, color: true } }
        }
      }
    }
  });

  const transformedTask = {
    ...completeTask,
    tags: completeTask!.taskTags.map(tt => tt.taskTag),
    taskTags: undefined
  };

  responseHandler.success(res, 'Task created successfully', { task: transformedTask }, 201);
});

export const updateTask = catchAsync(async (req: Request<{ id: string }, {}, UpdateTaskRequest>, res: Response): Promise<void> => {
  const { id } = req.params;
  const {
    patientName,
    patientDob,
    fileUrls,
    taskTypeId,
    assignedToId,
    statusId,
    dueDate,
    taskTagIds,
    note
  } = req.body;

  const existingTask = await prisma.task.findUnique({
    where: { id }
  });

  if (!existingTask) {
    return responseHandler.notFound(res, 'Task not found');
  }

  if (taskTypeId) {
    const taskType = await prisma.taskType.findUnique({ where: { id: taskTypeId } });
    if (!taskType) {
      return responseHandler.badRequest(res, 'Invalid task type');
    }
  }

  if (assignedToId) {
    const assignedTo = await prisma.user.findUnique({ where: { id: assignedToId } });
    if (!assignedTo) {
      return responseHandler.badRequest(res, 'Invalid assigned user');
    }
  }

  if (statusId) {
    const status = await prisma.taskStatus.findUnique({ where: { id: statusId } });
    if (!status) {
      return responseHandler.badRequest(res, 'Invalid task status');
    }
  }

  const updatedTask = await prisma.$transaction(async (tx) => {
    const task = await tx.task.update({
      where: { id },
      data: {
        ...(patientName && { patientName }),
        ...(patientDob && { patientDob: new Date(patientDob) }),
        ...(fileUrls !== undefined && { fileUrls }),
        ...(taskTypeId && { taskTypeId }),
        ...(assignedToId && { assignedToId }),
        ...(statusId && { statusId }),
        ...(dueDate && { dueDate: new Date(dueDate) }),
        ...(note !== undefined && { note })
      }
    });

    if (taskTagIds !== undefined) {
      await tx.taskTaskTag.deleteMany({
        where: { taskId: id }
      });

      if (taskTagIds.length > 0) {
        await tx.taskTaskTag.createMany({
          data: taskTagIds.map(tagId => ({
            taskId: id,
            taskTagId: tagId
          }))
        });
      }
    }

    return task;
  });

  const completeTask = await prisma.task.findUnique({
    where: { id },
    include: {
      taskType: { select: { id: true, name: true, color: true, isLab: true } },
      status: { select: { id: true, name: true, color: true } },
      assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      taskTags: {
        include: {
          taskTag: { select: { id: true, name: true, color: true } }
        }
      }
    }
  });

  const transformedTask = {
    ...completeTask,
    tags: completeTask!.taskTags.map(tt => tt.taskTag),
    taskTags: undefined
  };

  responseHandler.success(res, 'Task updated successfully', { task: transformedTask });
});

export const deleteTask = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existingTask = await prisma.task.findUnique({
    where: { id }
  });

  if (!existingTask) {
    return responseHandler.notFound(res, 'Task not found');
  }

  await prisma.task.delete({
    where: { id }
  });

  responseHandler.success(res, 'Task deleted successfully');
});

export const getMyTasks = catchAsync(async (req: Request<{}, {}, {}, GetTasksQuery>, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const {
    status,
    type,
    page = '1',
    limit = '10',
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const where: any = { assignedToId: userId };
  
  if (status) where.statusId = status;
  if (type) where.taskTypeId = type;

  const totalTasks = await prisma.task.count({ where });

  const tasks = await prisma.task.findMany({
    where,
    skip,
    take: limitNum,
    orderBy: { [sortBy]: sortOrder },
    include: {
      taskType: { select: { id: true, name: true, color: true, isLab: true } },
      status: { select: { id: true, name: true, color: true } },
      assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      taskTags: {
        include: {
          taskTag: { select: { id: true, name: true, color: true } }
        }
      },
      _count: { select: { comments: true } }
    }
  });

  const transformedTasks = tasks.map(task => ({
    ...task,
    tags: task.taskTags.map(tt => tt.taskTag),
    taskTags: undefined
  }));

  const totalPages = Math.ceil(totalTasks / limitNum);

  responseHandler.success(res, 'My tasks retrieved successfully', {
    tasks: transformedTasks,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalTasks,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrev: pageNum > 1
    }
  });
});

export const addComment = catchAsync(async (req: Request<{ id: string }, {}, CreateCommentRequest>, res: Response): Promise<void> => {
  const { id } = req.params;
  const { description, fileUrl } = req.body;
  const createdById = req.user!.userId;

  if (!description) {
    return responseHandler.badRequest(res, 'Comment description is required');
  }

  const task = await prisma.task.findUnique({
    where: { id }
  });

  if (!task) {
    return responseHandler.notFound(res, 'Task not found');
  }

  const comment = await prisma.comment.create({
    data: {
      description,
      fileUrl,
      taskId: id,
      createdById
    },
    include: {
      createdBy: {
        select: { id: true, firstName: true, lastName: true, email: true }
      }
    }
  });

  responseHandler.success(res, 'Comment added successfully', { comment }, 201);
});

export const getTaskComments = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { page = '1', limit = '20' } = req.query;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  const task = await prisma.task.findUnique({
    where: { id }
  });

  if (!task) {
    return responseHandler.notFound(res, 'Task not found');
  }

  const totalComments = await prisma.comment.count({
    where: { taskId: id }
  });

  const comments = await prisma.comment.findMany({
    where: { taskId: id },
    skip,
    take: limitNum,
    orderBy: { createdAt: 'desc' },
    include: {
      createdBy: {
        select: { id: true, firstName: true, lastName: true, email: true }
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

export const getTaskStats = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { timeframe = '30' } = req.query;

  const days = parseInt(timeframe as string);
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const [
    totalTasks,
    myTasks,
    completedTasks,
    overdueTasks,
    tasksByStatus,
    tasksByType,
    recentTasks
  ] = await Promise.all([
    prisma.task.count(),
    
    prisma.task.count({
      where: { assignedToId: userId }
    }),
    
    prisma.task.count({
      where: {
        status: { name: { in: ['Completed', 'Done', 'Finished'] } }
      }
    }),
    
    prisma.task.count({
      where: {
        dueDate: { lt: new Date() },
        status: { name: { notIn: ['Completed', 'Done', 'Finished'] } }
      }
    }),
    
    prisma.taskStatus.findMany({
      include: {
        _count: { select: { tasks: true } }
      }
    }),
    
    prisma.taskType.findMany({
      include: {
        _count: { select: { tasks: true } }
      }
    }),
    
    prisma.task.findMany({
      where: {
        createdAt: { gte: startDate }
      },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        status: { select: { name: true, color: true } },
        taskType: { select: { name: true, color: true } },
        assignedTo: { select: { firstName: true, lastName: true } }
      }
    })
  ]);

  responseHandler.success(res, 'Task statistics retrieved successfully', {
    stats: {
      totalTasks,
      myTasks,
      completedTasks,
      overdueTasks,
      tasksByStatus: tasksByStatus.map(status => ({
        name: status.name,
        color: status.color,
        count: status._count.tasks
      })),
      tasksByType: tasksByType.map(type => ({
        name: type.name,
        color: type.color,
        count: type._count.tasks
      })),
      recentTasks
    }
  });
});