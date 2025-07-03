import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { ActivityLogger } from '../utils/activityLogger';

const prisma = new PrismaClient();

interface CreateTaskRequest {
  patientName?: string;
  patientDob?: string;
  fileUrls?: string[];
  taskTypeId: string;
  assignedToId?: string;
  statusId: string;
  dueDate?: string;
  taskTagIds?: string[];
  description?: string;
}

interface UpdateTaskRequest {
  patientName?: string;
  patientDob?: string;
  fileUrls?: string[];
  taskTypeId?: string;
  assignedToId?: string | null;
  statusId?: string;
  dueDate?: string;
  taskTagIds?: string[];
  description?: string;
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
  category?: string; // 0: General, 1: Lab, 2: Imaging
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
    category
  } = req.query;

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;
  console.log('query', req.query);
  const where: any = {};
  
  if (req.user!.organizationId) {
    where.organizationId = req.user!.organizationId;
  } else {
    where.assignedById = req.user!.userId;
  }
  
  if (status) where.statusId = status;
  if (type) where.taskTypeId = type;
  if (assignedTo) where.assignedToId = assignedTo;
  if (assignedBy) where.assignedById = assignedBy;
  
  if (category !== undefined) {
    where.category = parseInt(category);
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
  console.log('totalTasks', totalTasks);
  const tasks = await prisma.task.findMany({
    where,
    skip,
    take: limitNum,
    orderBy: { [sortBy]: sortOrder },
    include: {
      taskType: {
        select: { id: true, name: true, color: true, category: true }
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

  const where: any = { id };
  
  // Filter by organization
  if (req.user!.organizationId) {
    where.organizationId = req.user!.organizationId;
  }

  const task = await prisma.task.findFirst({
    where,
    include: {
      taskType: {
        select: { id: true, name: true, color: true, category: true }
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
    description
  } = req.body;
  console.log(req.body);
  const assignedById = req.user!.userId;

  if (!taskTypeId || !statusId) {
    return responseHandler.badRequest(res, 'Missing required fields: taskTypeId, statusId');
  }

  const [taskType, assignedTo, status] = await Promise.all([
    prisma.taskType.findUnique({ where: { id: taskTypeId }, select: { id: true, name: true, color: true, category: true } }),
    assignedToId ? prisma.user.findUnique({ where: { id: assignedToId } }) : Promise.resolve(null),
    prisma.taskStatus.findUnique({ where: { id: statusId } })
  ]);

  if (!taskType) {
    return responseHandler.badRequest(res, 'Invalid task type');
  }
  if (assignedToId && !assignedTo) {
    return responseHandler.badRequest(res, 'Invalid assigned user');
  }
  if (!status) {
    return responseHandler.badRequest(res, 'Invalid task status');
  }

  const task = await prisma.$transaction(async (tx) => {
    const taskData: any = {
      fileUrls,
      category: taskType.category,
      taskTypeId,
      assignedById,
      statusId,
      description
    };
    
    if (patientName) taskData.patientName = patientName;
    
    if (patientDob) taskData.patientDob = new Date(patientDob);
    
    // For personal accounts (no organizationId), always assign to the current user
    // For organization accounts, use the provided assignedToId or leave null
    if (!req.user!.organizationId) {
      taskData.assignedToId = req.user!.userId;
    } else if (assignedToId) {
      taskData.assignedToId = assignedToId;
    }
    
    if (req.user!.organizationId) taskData.organizationId = req.user!.organizationId;
    if (dueDate) taskData.dueDate = new Date(dueDate);

    const newTask = await tx.task.create({
      data: taskData,
      include: {
        taskType: { select: { id: true, name: true, color: true, category: true } },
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

    // Create initial comment with description and first attachment
    if (description || (fileUrls && fileUrls.length > 0)) {
      await tx.comment.create({
        data: {
          description: description || 'File attachment',
          fileUrl: fileUrls && fileUrls.length > 0 ? fileUrls[0] : undefined,
          taskId: newTask.id,
          createdById: assignedById
        }
      });
    }

    return newTask;
  });

  const completeTask = await prisma.task.findUnique({
    where: { id: task.id },
    include: {
      taskType: { select: { id: true, name: true, color: true, category: true } },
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

  // Log task creation activity
  await ActivityLogger.logTaskCreation(
    assignedById,
    task.id,
    transformedTask,
    req
  );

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
    description
  } = req.body;

  const where: any = { id };
  
  // Filter by organization
  if (req.user!.organizationId) {
    where.organizationId = req.user!.organizationId;
  }

  const existingTask = await prisma.task.findFirst({
    where,
    include: {
      taskType: { select: { id: true, name: true, color: true, category: true } },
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

  if (!existingTask) {
    return responseHandler.notFound(res, 'Task not found');
  }

  let taskType: { id: string, name: string, color: string, category: number } | null = null;
  if (taskTypeId) {
    taskType = await prisma.taskType.findUnique({ 
      where: { id: taskTypeId },
      select: { id: true, name: true, color: true, category: true }
    });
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

  await prisma.$transaction(async (tx) => {
    const updateData: any = {};
    
    if (patientName) updateData.patientName = patientName;
    if (patientDob) updateData.patientDob = new Date(patientDob);
    if (fileUrls !== undefined) updateData.fileUrls = fileUrls;
    if (taskTypeId) {
      updateData.taskTypeId = taskTypeId;
      updateData.category = taskType!.category;
    }
    
    if (!req.user!.organizationId) {
      updateData.assignedToId = req.user!.userId;
    } else {
      if (assignedToId !== undefined) updateData.assignedToId = assignedToId;
      if (assignedToId === "") updateData.assignedToId = null;
    }
    
    if (statusId) updateData.statusId = statusId;
    if (dueDate) updateData.dueDate = new Date(dueDate);
    if (description !== undefined) updateData.description = description;

    const task = await tx.task.update({
      where: { id },
      data: updateData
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

    // Add new description or file attachment as single comment if provided
    if (description || (fileUrls && fileUrls.length > 0)) {
      await tx.comment.create({
        data: {
          description: description || 'File attachment',
          fileUrl: fileUrls && fileUrls.length > 0 ? fileUrls[0] : undefined,
          taskId: id,
          createdById: req.user!.userId
        }
      });
    }

    return task;
  });

  const completeTask = await prisma.task.findUnique({
    where: { id },
    include: {
      taskType: { select: { id: true, name: true, color: true, category: true } },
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

  const changes: any = {};
  if (patientName && patientName !== existingTask.patientName) {
    changes.patientName = { old: existingTask.patientName, new: patientName };
  }
  if (patientDob && new Date(patientDob).getTime() !== existingTask.patientDob?.getTime()) {
    changes.patientDob = { old: existingTask.patientDob, new: new Date(patientDob) };
  }
  if (fileUrls !== undefined && JSON.stringify(fileUrls) !== JSON.stringify(existingTask.fileUrls)) {
    changes.fileUrls = { old: existingTask.fileUrls, new: fileUrls };
  }
  if (taskTypeId && taskTypeId !== existingTask.taskTypeId) {
    changes.taskType = { old: existingTask.taskType, new: completeTask!.taskType };
  }
  if (assignedToId !== undefined && assignedToId !== existingTask.assignedToId) {
    changes.assignedTo = { old: existingTask.assignedTo, new: completeTask!.assignedTo };
  }
  if (statusId && statusId !== existingTask.statusId) {
    changes.status = { old: existingTask.status, new: completeTask!.status };
  }
  if (dueDate && new Date(dueDate).getTime() !== existingTask.dueDate?.getTime()) {
    changes.dueDate = { old: existingTask.dueDate, new: new Date(dueDate) };
  }
  if (description !== undefined && description !== existingTask.description) {
    changes.description = { old: existingTask.description, new: description };
  }
  if (taskTagIds !== undefined) {
    const oldTagIds = existingTask.taskTags.map(tt => tt.taskTagId).sort();
    const newTagIds = taskTagIds.sort();
    if (JSON.stringify(oldTagIds) !== JSON.stringify(newTagIds)) {
      changes.tags = { 
        old: existingTask.taskTags.map(tt => tt.taskTag), 
        new: transformedTask.tags 
      };
    }
  }

  if (Object.keys(changes).length > 0) {
    const specificLogsCreated = new Set<string>();

    if (changes.assignedTo) {
      specificLogsCreated.add('assignedTo');
      if (changes.assignedTo.old && !changes.assignedTo.new) {
        await ActivityLogger.logTaskUnassignment(
          req.user!.userId,
          id,
          changes.assignedTo.old,
          req
        );
      } else if (!changes.assignedTo.old && changes.assignedTo.new) {
        await ActivityLogger.logTaskAssignment(
          req.user!.userId,
          id,
          changes.assignedTo.new.id,
          changes.assignedTo.new,
          req
        );
      } else if (changes.assignedTo.old && changes.assignedTo.new) {
        await ActivityLogger.logTaskUnassignment(
          req.user!.userId,
          id,
          changes.assignedTo.old,
          req
        );
        await ActivityLogger.logTaskAssignment(
          req.user!.userId,
          id,
          changes.assignedTo.new.id,
          changes.assignedTo.new,
          req
        );
      }
    }

    if (changes.status) {
      specificLogsCreated.add('status');
      await ActivityLogger.logStatusChange(
        req.user!.userId,
        id,
        changes.status.old,
        changes.status.new,
        req
      );
    }

    const remainingChanges = Object.keys(changes).filter(key => !specificLogsCreated.has(key));
    
    if (remainingChanges.length > 0) {
      const filteredChanges: any = {};
      remainingChanges.forEach(key => {
        filteredChanges[key] = changes[key];
      });

      const oldTransformed = {
        ...existingTask,
        tags: existingTask.taskTags.map(tt => tt.taskTag),
        taskTags: undefined
      };

      await ActivityLogger.logTaskUpdate(
        req.user!.userId,
        id,
        oldTransformed,
        transformedTask,
        filteredChanges,
        req
      );
    }
  }

  responseHandler.success(res, 'Task updated successfully', { task: transformedTask });
});

export const deleteTask = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const where: any = { id };
  
  if (req.user!.organizationId) {
    where.organizationId = req.user!.organizationId;
  }

  const existingTask = await prisma.task.findFirst({
    where,
    include: {
      taskType: { select: { id: true, name: true, color: true, category: true } },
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

  if (!existingTask) {
    return responseHandler.notFound(res, 'Task not found');
  }

  const transformedTaskForLog = {
    ...existingTask,
    tags: existingTask.taskTags.map(tt => tt.taskTag),
    taskTags: undefined
  };

  await prisma.task.delete({
    where: { id }
  });

  // Log task deletion activity
  await ActivityLogger.logTaskDeletion(
    req.user!.userId,
    id,
    transformedTaskForLog,
    req
  );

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
  
  if (req.user!.organizationId) {
    where.organizationId = req.user!.organizationId;
  }
  
  if (status) where.statusId = status;
  if (type) where.taskTypeId = type;

  const totalTasks = await prisma.task.count({ where });

  const tasks = await prisma.task.findMany({
    where,
    skip,
    take: limitNum,
    orderBy: { [sortBy]: sortOrder },
    include: {
      taskType: { select: { id: true, name: true, color: true, category: true } },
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

  const where: any = { id };
  
  if (req.user!.organizationId) {
    where.organizationId = req.user!.organizationId;
  }

  const task = await prisma.task.findFirst({
    where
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

  // Log comment addition activity
  await ActivityLogger.logCommentAdd(
    createdById,
    id,
    comment,
    req
  );

  responseHandler.success(res, 'Comment added successfully', { comment }, 201);
});

export const getTaskComments = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { page = '1', limit = '20' } = req.query;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  const where: any = { id };
  
  if (req.user!.organizationId) {
    where.organizationId = req.user!.organizationId;
  }

  const task = await prisma.task.findFirst({
    where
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
    prisma.task.count({
      where: req.user!.organizationId ? { organizationId: req.user!.organizationId } as any : {}
    }),
    
    prisma.task.count({
      where: {
        assignedToId: userId,
        ...(req.user!.organizationId && { organizationId: req.user!.organizationId } as any)
      }
    }),
    
    prisma.task.count({
      where: {
        status: { name: { in: ['Results Given', 'Closed'] } },
        ...(req.user!.organizationId && { organizationId: req.user!.organizationId } as any)
      }
    }),
    
    prisma.task.count({
      where: {
        dueDate: { lt: new Date() },
        status: { name: { notIn: ['Results Given', 'Closed'] } },
        ...(req.user!.organizationId && { organizationId: req.user!.organizationId } as any)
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
        createdAt: { gte: startDate },
        ...(req.user!.organizationId && { organizationId: req.user!.organizationId } as any)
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

export const getTaskActivityLogs = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { page = '1', limit = '20' } = req.query;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);

  const where: any = { id };
  
  // Filter by organization
  if (req.user!.organizationId) {
    where.organizationId = req.user!.organizationId;
  }

  // Verify task exists and user has access
  const task = await prisma.task.findFirst({
    where
  });

  if (!task) {
    return responseHandler.notFound(res, 'Task not found');
  }

  const result = await ActivityLogger.getTaskActivityLogs(id, pageNum, limitNum);

  responseHandler.success(res, 'Task activity logs retrieved successfully', result);
});