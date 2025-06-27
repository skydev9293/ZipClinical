import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';

const prisma = new PrismaClient();

export const getTaskStatuses = async (req: Request, res: Response) => {
  try {
    const statuses = await prisma.taskStatus.findMany({
      orderBy: { createdAt: 'desc' }
    });

    return responseHandler.success(res, 'Task statuses retrieved successfully', { statuses });
  } catch (error: any) {
    console.error('Get task statuses error:', error);
    return responseHandler.error(res, 'Failed to retrieve task statuses', 500);
  }
};

export const createTaskStatus = async (req: Request, res: Response) => {
  try {
    const { name, color, isActive = true, isLab = false } = req.body;

    if (!name || !color) {
      return responseHandler.success(res, 'Name and color are required', 400);
    }

    const existingStatus = await prisma.taskStatus.findUnique({
      where: { name }
    });

    if (existingStatus) {
      return responseHandler.conflict(res, 'Task status with this name already exists');
    }

    const status = await prisma.taskStatus.create({
      data: { name, color, isActive, isLab }
    });

    return responseHandler.success(res, 'Task status created successfully', { status }, 201);
  } catch (error: any) {
    console.error('Create task status error:', error);
    return responseHandler.error(res, 'Failed to create task status', 500);
  }
};

export const updateTaskStatus = async (req: Request, res: Response) => {
  try {
    const { name, color, isActive, isLab, id } = req.body;

    const existingStatus = await prisma.taskStatus.findUnique({
      where: { id }
    });

    if (!existingStatus) {
      return responseHandler.notFound(res, 'Task status not found');
    }   

    if (name && name !== existingStatus.name) {
      const duplicateStatus = await prisma.taskStatus.findUnique({
        where: { name }
      });

      if (duplicateStatus && duplicateStatus.id !== id) {
        return responseHandler.conflict(res, 'Task status with this name already exists');
      }
    }

    const status = await prisma.taskStatus.update({
      where: { id },
      data: { name, color, isActive, isLab }
    });

    return responseHandler.success(res, 'Task status updated successfully', { status });
  } catch (error: any) {
    console.error('Update task status error:', error);
    return responseHandler.error(res, 'Failed to update task status', 500);
  }
};

export const deleteTaskStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const existingStatus = await prisma.taskStatus.findUnique({
      where: { id }
    });

    if (!existingStatus) {
      return responseHandler.notFound(res, 'Task status not found');
    }

    await prisma.taskStatus.delete({
      where: { id }
    });

    return responseHandler.success(res, 'Task status deleted successfully');
  } catch (error: any) {
    console.error('Delete task status error:', error);
    return responseHandler.error(res, 'Failed to delete task status', 500);
  }
};

export const toggleTaskStatusStatus = async (req: Request, res: Response) => {
  try {
    const { statusId } = req.body;

    const status = await prisma.taskStatus.findUnique({
      where: { id: statusId }
    });

    if (!status) {
      return responseHandler.notFound(res, 'Task status not found');
    }

    const updatedStatus = await prisma.taskStatus.update({
      where: { id: statusId },
      data: { isActive: !status.isActive }
    });

    return responseHandler.success(res, 'Task status status updated successfully', { status: updatedStatus });
  } catch (error: any) {
    console.error('Toggle task status error:', error);
    return responseHandler.error(res, 'Failed to toggle task status', 500);
  }
};

// Task Type Controllers
export const getTaskTypes = async (req: Request, res: Response) => {
  try {
    const types = await prisma.taskType.findMany({
      orderBy: { createdAt: 'desc' }
    });

    return responseHandler.success(res, 'Task types retrieved successfully', { types });
  } catch (error: any) {
    console.error('Get task types error:', error);
    return responseHandler.error(res, 'Failed to retrieve task types', 500);
  }
};

export const createTaskType = async (req: Request, res: Response) => {
  try {
    const { name, color, isActive = true, isLab = false } = req.body;

    if (!name || !color) {
      return responseHandler.badRequest(res, 'Name and color are required');
    }

    const existingType = await prisma.taskType.findUnique({
      where: { name }
    });

    if (existingType) {
      return responseHandler.conflict(res, 'Task type with this name already exists');
    }

    const type = await prisma.taskType.create({
      data: { name, color, isActive, isLab }
    });

    return responseHandler.success(res, 'Task type created successfully', { type }, 201);
  } catch (error: any) {
    console.error('Create task type error:', error);
    return responseHandler.error(res, 'Failed to create task type', 500);
  }
};

export const updateTaskType = async (req: Request, res: Response) => {
  try {
    const { name, color, isActive, isLab, id } = req.body;

    const existingType = await prisma.taskType.findUnique({
      where: { id }
    });

    if (!existingType) {
      return responseHandler.notFound(res, 'Task type not found');
    }

    if (name && name !== existingType.name) {
      const duplicateType = await prisma.taskType.findUnique({
        where: { name }
      });

      if (duplicateType && duplicateType.id !== id) {
        return responseHandler.conflict(res, 'Task type with this name already exists');
      }
    }

    const type = await prisma.taskType.update({
      where: { id },
      data: { name, color, isActive, isLab }
    });

    return responseHandler.success(res, 'Task type updated successfully', { type });
  } catch (error: any) {
    console.error('Update task type error:', error);
    return responseHandler.error(res, 'Failed to update task type', 500);
  }
};

export const deleteTaskType = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const existingType = await prisma.taskType.findUnique({
      where: { id }
    });

    if (!existingType) {
      return responseHandler.notFound(res, 'Task type not found');
    }

    await prisma.taskType.delete({
      where: { id }
    });

    return responseHandler.success(res, 'Task type deleted successfully');
  } catch (error: any) {
    console.error('Delete task type error:', error);
    return responseHandler.error(res, 'Failed to delete task type', 500);
  }
};

export const toggleTaskTypeStatus = async (req: Request, res: Response) => {
  try {
    const { typeId } = req.body;

    const type = await prisma.taskType.findUnique({
      where: { id: typeId }
    });

    if (!type) {
      return responseHandler.notFound(res, 'Task type not found');
    }

    const updatedType = await prisma.taskType.update({
      where: { id: typeId },
      data: { isActive: !type.isActive }
    });

    return responseHandler.success(res, 'Task type status updated successfully', { type: updatedType });
  } catch (error: any) {
    console.error('Toggle task type error:', error);
    return responseHandler.error(res, 'Failed to toggle task type', 500);
  }
};

// Task Template Controllers
export const getTaskTags = async (req: Request, res: Response) => {
  try {
    const templates = await prisma.taskTag.findMany({
      orderBy: { createdAt: 'desc' }
    });

    return responseHandler.success(res, 'Task templates retrieved successfully', { templates });
  } catch (error: any) {
    console.error('Get task templates error:', error);
    return responseHandler.error(res, 'Failed to retrieve task templates', 500);
  }
};

export const createTaskTag = async (req: Request, res: Response) => {
  try {
    const { name, color, isActive = true } = req.body;

    if (!name || !color) {
      return responseHandler.badRequest(res, 'Name and color are required');
    }

    const existingTemplate = await prisma.taskTag.findUnique({
      where: { name }
    });

    if (existingTemplate) {
      return responseHandler.conflict(res, 'Task template with this name already exists');
    }

    const template = await prisma.taskTag.create({
      data: { name, color, isActive }
    });

    return responseHandler.success(res, 'Task template created successfully', { template }, 201);
  } catch (error: any) {
    console.error('Create task template error:', error);
    return responseHandler.error(res, 'Failed to create task template', 500);
  }
};

export const updateTaskTag = async (req: Request, res: Response) => {
  try {
    const { name, color, isActive, id } = req.body;

    const existingTemplate = await prisma.taskTag.findUnique({
      where: { id }
    });

    if (!existingTemplate) {
      return responseHandler.notFound(res, 'Task template not found');
    }

    if (name && name !== existingTemplate.name) {
      const duplicateTemplate = await prisma.taskTag.findUnique({
        where: { name }
      });

      if (duplicateTemplate && duplicateTemplate.id !== id) {
        return responseHandler.conflict(res, 'Task template with this name already exists');
      }
    }

    const template = await prisma.taskTag.update({
      where: { id },
      data: { name, color, isActive }
    });

    return responseHandler.success(res, 'Task template updated successfully', { template });
  } catch (error: any) {
    console.error('Update task template error:', error);
    return responseHandler.error(res, 'Failed to update task template', 500);
  }
};

export const deleteTaskTag = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const existingTemplate = await prisma.taskTag.findUnique({
      where: { id }
    });

    if (!existingTemplate) {
      return responseHandler.notFound(res, 'Task template not found');
    }

    await prisma.taskTag.delete({
      where: { id }
    });

    return responseHandler.success(res, 'Task template deleted successfully');
  } catch (error: any) {
    console.error('Delete task template error:', error);
    return responseHandler.error(res, 'Failed to delete task template', 500);
  }
};

export const toggleTaskTagStatus = async (req: Request, res: Response) => {
  try {
    const { templateId } = req.body;

    const template = await prisma.taskTag.findUnique({
      where: { id: templateId }
    });

    if (!template) {
      return responseHandler.notFound(res, 'Task template not found');
    }

    const updatedTemplate = await prisma.taskTag.update({
      where: { id: templateId },
      data: { isActive: !template.isActive }
    });

    return responseHandler.success(res, 'Task template status updated successfully', { template: updatedTemplate });
  } catch (error: any) {
    console.error('Toggle task template error:', error);
    return responseHandler.error(res, 'Failed to toggle task template', 500);
  }
}; 