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
  category?: string;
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
        select: { id: true, name: true, color: true, isFinal: true }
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
        status: { select: { id: true, name: true, color: true, isFinal: true } },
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
      status: { select: { id: true, name: true, color: true, isFinal: true } },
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
  
  if (req.user!.organizationId) {
    where.organizationId = req.user!.organizationId;
  }

  const task = await prisma.task.findFirst({
    where
  });

  if (!task) {
    return responseHandler.notFound(res, 'Task not found');
  }

  const result = await ActivityLogger.getTaskActivityLogs(id, pageNum, limitNum);

  responseHandler.success(res, 'Task activity logs retrieved successfully', result);
});

interface AuditFilters {
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
  taskTypeId?: string;
  days?: string;
}

export const getAdminAuditStats = catchAsync(async (req: Request<{}, {}, {}, AuditFilters>, res: Response): Promise<void> => {
  if (!req.user!.isAdmin) {
    return responseHandler.forbidden(res, 'Access denied: Admin privileges required');
  }

  const { userId, dateFrom, dateTo, taskTypeId, days = '30' } = req.query;

  const endDate = dateTo ? new Date(dateTo) : new Date();
  const startDate = dateFrom ? new Date(dateFrom) : new Date();
  if (!dateFrom) {
    startDate.setDate(startDate.getDate() - parseInt(days));
  }

  const baseFilters: any = {
    createdAt: {
      gte: startDate,
      lte: endDate
    }
  };

  if (req.user!.organizationId) {
    baseFilters.organizationId = req.user!.organizationId;
  }

  if (taskTypeId) {
    baseFilters.taskTypeId = taskTypeId;
  }

  const userFilters: any = {};
  if (req.user!.organizationId) {
    userFilters.organizationId = req.user!.organizationId;
  }
  if (userId) {
    userFilters.id = userId;
  }

  const users = await prisma.user.findMany({
    where: userFilters,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: {
        select: { name: true, displayName: true }
      }
    }
  });

  const userStats = await Promise.all(
    users.map(async (user) => {
      const [tasksCreated, tasksCompleted, tasksAssigned] = await Promise.all([
        prisma.task.count({
          where: {
            ...baseFilters,
            assignedById: user.id
          }
        }),
        prisma.task.count({
          where: {
            ...baseFilters,
            assignedToId: user.id,
            status: {
              isFinal: true
            }
          }
        }),
        prisma.task.count({
          where: {
            ...baseFilters,
            assignedToId: user.id
          }
        })
      ]);

      const completionRatio = tasksAssigned > 0 ? (tasksCompleted / tasksAssigned) * 100 : 0;
      const creationVsCompletionRatio = tasksCreated > 0 ? tasksCompleted / tasksCreated : 0;

      return {
        user: {
          id: user.id,
          name: `${user.firstName} ${user.lastName || ''}`.trim(),
          email: user.email,
          role: user.role.displayName || user.role.name
        },
        stats: {
          tasksCreated,
          tasksCompleted,
          tasksAssigned,
          completionRatio: Math.round(completionRatio * 100) / 100,
          creationVsCompletionRatio: Math.round(creationVsCompletionRatio * 100) / 100
        }
      };
    })
  );

  const totalTasksCreated = userStats.reduce((sum, stat) => sum + stat.stats.tasksCreated, 0);
  const totalTasksCompleted = userStats.reduce((sum, stat) => sum + stat.stats.tasksCompleted, 0);
  const totalTasksAssigned = userStats.reduce((sum, stat) => sum + stat.stats.tasksAssigned, 0);

  responseHandler.success(res, 'Admin audit statistics retrieved successfully', {
    dateRange: {
      from: startDate,
      to: endDate,
      days: Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
    },
    overallStats: {
      totalTasksCreated,
      totalTasksCompleted,
      totalTasksAssigned,
      overallCompletionRate: totalTasksAssigned > 0 ? Math.round((totalTasksCompleted / totalTasksAssigned) * 100 * 100) / 100 : 0
    },
    userStats: userStats.sort((a, b) => b.stats.tasksCompleted - a.stats.tasksCompleted)
  });
});

export const getTopPerformers = catchAsync(async (req: Request<{}, {}, {}, AuditFilters>, res: Response): Promise<void> => {
  if (!req.user!.isAdmin) {
    return responseHandler.forbidden(res, 'Access denied: Admin privileges required');
  }

  const { days = '30' } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(days));

  const baseFilters: any = {
    createdAt: { gte: startDate }
  };

  if (req.user!.organizationId) {
    baseFilters.organizationId = req.user!.organizationId;
  }

  const users = await prisma.user.findMany({
    where: req.user!.organizationId ? { organizationId: req.user!.organizationId } : {},
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: {
        select: { name: true, displayName: true }
      },
      tasksAssigned: {
        where: {
          ...baseFilters,
          status: {
            isFinal: true
          }
        },
        select: {
          id: true,
          taskType: {
            select: { name: true, color: true }
          }
        }
      }
    }
  });

  const topPerformers = users
    .map(user => ({
      user: {
        id: user.id,
        name: `${user.firstName} ${user.lastName || ''}`.trim(),
        email: user.email,
        role: user.role.displayName || user.role.name
      },
      completedTasks: user.tasksAssigned.length,
      taskTypes: user.tasksAssigned.reduce((acc: any, task) => {
        const typeName = task.taskType.name;
        acc[typeName] = (acc[typeName] || 0) + 1;
        return acc;
      }, {})
    }))
    .filter(performer => performer.completedTasks > 0)
    .sort((a, b) => b.completedTasks - a.completedTasks);

  responseHandler.success(res, 'Top performers retrieved successfully', {
    period: `Last ${days} days`,
    topPerformers: topPerformers.slice(0, 10)
  });
});

export const getMostTaskCreators = catchAsync(async (req: Request<{}, {}, {}, AuditFilters>, res: Response): Promise<void> => {
  if (!req.user!.isAdmin) {
    return responseHandler.forbidden(res, 'Access denied: Admin privileges required');
  }

  const { days = '30' } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(days));

  const baseFilters: any = {
    createdAt: { gte: startDate }
  };

  if (req.user!.organizationId) {
    baseFilters.organizationId = req.user!.organizationId;
  }

  const users = await prisma.user.findMany({
    where: req.user!.organizationId ? { organizationId: req.user!.organizationId } : {},
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: {
        select: { name: true, displayName: true }
      },
      tasksCreated: {
        where: baseFilters,
        select: {
          id: true,
          taskType: {
            select: { name: true, color: true }
          }
        }
      }
    }
  });

  const mostCreators = users
    .map(user => ({
      user: {
        id: user.id,
        name: `${user.firstName} ${user.lastName || ''}`.trim(),
        email: user.email,
        role: user.role.displayName || user.role.name
      },
      createdTasks: user.tasksCreated.length,
      taskTypes: user.tasksCreated.reduce((acc: any, task) => {
        const typeName = task.taskType.name;
        acc[typeName] = (acc[typeName] || 0) + 1;
        return acc;
      }, {})
    }))
    .filter(creator => creator.createdTasks > 0)
    .sort((a, b) => b.createdTasks - a.createdTasks);

  responseHandler.success(res, 'Most task creators retrieved successfully', {
    period: `Last ${days} days`,
    mostCreators: mostCreators.slice(0, 10)
  });
});

export const getUsersWithNoCompletions = catchAsync(async (req: Request<{}, {}, {}, AuditFilters>, res: Response): Promise<void> => {
  if (!req.user!.isAdmin) {
    return responseHandler.forbidden(res, 'Access denied: Admin privileges required');
  }

  const { days = '30' } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(days));

  const baseFilters: any = {
    createdAt: { gte: startDate }
  };

  if (req.user!.organizationId) {
    baseFilters.organizationId = req.user!.organizationId;
  }

  const users = await prisma.user.findMany({
    where: req.user!.organizationId ? { organizationId: req.user!.organizationId } : {},
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: {
        select: { name: true, displayName: true }
      },
      tasksAssigned: {
        where: {
          ...baseFilters,
          status: {
            isFinal: true
          }
        },
        select: { id: true }
      },
      tasksCreated: {
        where: baseFilters,
        select: { id: true }
      }
    }
  });

  const usersWithNoCompletions = users
    .filter(user => user.tasksAssigned.length === 0)
    .map(user => ({
      user: {
        id: user.id,
        name: `${user.firstName} ${user.lastName || ''}`.trim(),
        email: user.email,
        role: user.role.displayName || user.role.name
      },
      completedTasks: 0,
      createdTasks: user.tasksCreated.length
    }))
    .sort((a, b) => b.createdTasks - a.createdTasks);

  responseHandler.success(res, 'Users with no completions retrieved successfully', {
    period: `Last ${days} days`,
    usersWithNoCompletions
  });
});

export const getCompletionLeaderboard = catchAsync(async (req: Request<{}, {}, {}, AuditFilters>, res: Response): Promise<void> => {
  if (!req.user!.isAdmin) {
    return responseHandler.forbidden(res, 'Access denied: Admin privileges required');
  }

  const { days = '30' } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(days));

  const baseFilters: any = {
    createdAt: { gte: startDate }
  };

  if (req.user!.organizationId) {
    baseFilters.organizationId = req.user!.organizationId;
  }

  const users = await prisma.user.findMany({
    where: req.user!.organizationId ? { organizationId: req.user!.organizationId } : {},
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: {
        select: { name: true, displayName: true }
      },
      tasksAssigned: {
        where: baseFilters,
        select: {
          id: true,
          status: {
            select: { isFinal: true }
          },
          taskType: {
            select: { name: true, color: true }
          }
        }
      },
      tasksCreated: {
        where: baseFilters,
        select: { id: true }
      }
    }
  });

  const leaderboard = users
    .map((user, index) => {
      const completedTasks = user.tasksAssigned.filter(task => task.status.isFinal).length;
      const totalAssignedTasks = user.tasksAssigned.length;
      const createdTasks = user.tasksCreated.length;
      const completionRate = totalAssignedTasks > 0 ? (completedTasks / totalAssignedTasks) * 100 : 0;

      return {
        rank: 0,
        user: {
          id: user.id,
          name: `${user.firstName} ${user.lastName || ''}`.trim(),
          email: user.email,
          role: user.role.displayName || user.role.name
        },
        performance: {
          completedTasks,
          totalAssignedTasks,
          createdTasks,
          completionRate: Math.round(completionRate * 100) / 100,
          efficiency: completedTasks > 0 ? Math.round((completedTasks / (createdTasks + 1)) * 100) / 100 : 0
        }
      };
    })
    .sort((a, b) => {
      if (b.performance.completedTasks !== a.performance.completedTasks) {
        return b.performance.completedTasks - a.performance.completedTasks;
      }
      return b.performance.completionRate - a.performance.completionRate;
    })
    .map((user, index) => ({
      ...user,
      rank: index + 1
    }));

  responseHandler.success(res, 'Completion leaderboard retrieved successfully', {
    period: `Last ${days} days`,
    leaderboard
  });
});

export const getAuditSummary = catchAsync(async (req: Request<{}, {}, {}, AuditFilters>, res: Response): Promise<void> => {
  if (!req.user!.isAdmin) {
    return responseHandler.forbidden(res, 'Access denied: Admin privileges required');
  }

  const { days = '7' } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(days));

  const baseFilters: any = {
    createdAt: { gte: startDate }
  };

  if (req.user!.organizationId) {
    baseFilters.organizationId = req.user!.organizationId;
  }

  const [
    totalTasks,
    completedTasks,
    activeTasks,
    overdueTasks,
    tasksByType,
    tasksByStatus,
    recentActivity
  ] = await Promise.all([
    prisma.task.count({ where: baseFilters }),
    prisma.task.count({
      where: {
        ...baseFilters,
        status: { isFinal: true }
      }
    }),
    prisma.task.count({
      where: {
        ...baseFilters,
        status: { isFinal: false }
      }
    }),
    prisma.task.count({
      where: {
        ...baseFilters,
        dueDate: { lt: new Date() },
        status: { isFinal: false }
      }
    }),
    prisma.taskType.findMany({
      select: {
        name: true,
        color: true,
        _count: {
          select: {
            tasks: {
              where: baseFilters
            }
          }
        }
      }
    }),
    prisma.taskStatus.findMany({
      select: {
        name: true,
        color: true,
        isFinal: true,
        _count: {
          select: {
            tasks: {
              where: baseFilters
            }
          }
        }
      }
    }),
    prisma.activityLog.findMany({
      where: {
        createdAt: { gte: startDate }
      },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { firstName: true, lastName: true }
        },
        task: {
          select: { id: true, description: true }
        }
      }
    })
  ]);

  const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  responseHandler.success(res, 'Audit summary retrieved successfully', {
    period: `Last ${days} days`,
    summary: {
      totalTasks,
      completedTasks,
      activeTasks,
      overdueTasks,
      completionRate: Math.round(completionRate * 100) / 100,
      tasksByType: tasksByType.map(type => ({
        name: type.name,
        color: type.color,
        count: type._count.tasks
      })),
      tasksByStatus: tasksByStatus.map(status => ({
        name: status.name,
        color: status.color,
        isFinal: status.isFinal,
        count: status._count.tasks
      })),
      recentActivity: recentActivity.map(activity => ({
        id: activity.id,
        action: activity.action,
        description: activity.description,
        user: `${activity.user.firstName} ${activity.user.lastName || ''}`.trim(),
        taskId: activity.task.id,
        createdAt: activity.createdAt
      }))
    }
  });
});