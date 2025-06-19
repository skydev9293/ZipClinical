import { Request, Response } from 'express';
import { PrismaClient, PromptCategory } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';

const prisma = new PrismaClient();

interface CreatePromptRequest {
  title: string;
  content: string;
  category: PromptCategory;
  description?: string;
  temperature?: number;
  isActive?: boolean;
  isSystem?: boolean;
  version?: string;
  tags?: string[];
  isGlobal?: boolean;
  organizationIds?: string[];
}

interface UpdatePromptRequest extends CreatePromptRequest {
  id: string;
}

interface AssignPromptToOrganizationsRequest {
  promptId: string;
  organizationIds: string[];
}

const getAllPrompts = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const prompts = await prisma.prompt.findMany({
    include: {
      promptOrganizations: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              type: true
            }
          }
        }
      }
    },
    orderBy: [
      { isActive: 'desc' },
      { updatedAt: 'desc' }
    ]
  });

  responseHandler.success(res, 'Prompts retrieved successfully', { prompts });
});

// Get prompts for a specific user based on their organization
const getPromptsForUser = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?.id;

  if (!userId) {
    return responseHandler.unauthorized(res, 'User not authenticated');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { organizationId: true }
  });

  if (!user) {
    return responseHandler.notFound(res, 'User not found');
  }

  // Get global prompts and organization-specific prompts
  const whereClause = {
    isActive: true,
    OR: [
      { isGlobal: true },
      ...(user.organizationId ? [{
        promptOrganizations: {
          some: {
            organizationId: user.organizationId
          }
        }
      }] : [])
    ]
  };

  const prompts = await prisma.prompt.findMany({
    where: whereClause,
    include: {
      promptOrganizations: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              type: true
            }
          }
        }
      }
    },
    orderBy: [
      { usageCount: 'desc' },
      { updatedAt: 'desc' }
    ]
  });

  responseHandler.success(res, 'User prompts retrieved successfully', { prompts });
});

const getPromptById = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const prompt = await prisma.prompt.findUnique({
    where: { id },
    include: {
      promptOrganizations: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              type: true,
              isActive: true
            }
          }
        }
      }
    }
  });

  if (!prompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  responseHandler.success(res, 'Prompt retrieved successfully', { prompt });
});

const createPrompt = catchAsync(async (req: Request<{}, {}, CreatePromptRequest>, res: Response): Promise<void> => {
  const {
    title,
    content,
    category,
    description,
    temperature = 0.7,
    isActive = true,
    isSystem = false,
    version = '1.0',
    tags = [],
    isGlobal = false,
    organizationIds = []
  } = req.body;

  // Create prompt
  const prompt = await prisma.prompt.create({
    data: {
      title,
      content,
      category,
      description,
      temperature,
      isActive,
      isSystem,
      version,
      tags,
      isGlobal
    }
  });

  // If not global and organizationIds provided, create associations
  if (!isGlobal && organizationIds.length > 0) {
    await prisma.promptOrganization.createMany({
      data: organizationIds.map(orgId => ({
        promptId: prompt.id,
        organizationId: orgId
      }))
    });
  }

  // Fetch the created prompt with associations
  const createdPrompt = await prisma.prompt.findUnique({
    where: { id: prompt.id },
    include: {
      promptOrganizations: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              type: true
            }
          }
        }
      }
    }
  });

  responseHandler.success(res, 'Prompt created successfully', { prompt: createdPrompt });
});

const updatePrompt = catchAsync(async (req: Request<{}, {}, UpdatePromptRequest>, res: Response): Promise<void> => {
  const { id, organizationIds, ...updateData } = req.body;

  const existingPrompt = await prisma.prompt.findUnique({
    where: { id }
  });

  if (!existingPrompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  // Update prompt data
  const prompt = await prisma.prompt.update({
    where: { id },
    data: updateData
  });

  // Update organization associations if provided
  if (organizationIds !== undefined) {
    // Remove existing associations
    await prisma.promptOrganization.deleteMany({
      where: { promptId: id }
    });

    // Create new associations if not global and organizationIds provided
    if (!updateData.isGlobal && organizationIds.length > 0) {
      await prisma.promptOrganization.createMany({
        data: organizationIds.map(orgId => ({
          promptId: id,
          organizationId: orgId
        }))
      });
    }
  }

  // Fetch updated prompt with associations
  const updatedPrompt = await prisma.prompt.findUnique({
    where: { id },
    include: {
      promptOrganizations: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              type: true
            }
          }
        }
      }
    }
  });

  responseHandler.success(res, 'Prompt updated successfully', { prompt: updatedPrompt });
});

const assignPromptToOrganizations = catchAsync(async (req: Request<{}, {}, AssignPromptToOrganizationsRequest>, res: Response): Promise<void> => {
  const { promptId, organizationIds } = req.body;

  const existingPrompt = await prisma.prompt.findUnique({
    where: { id: promptId }
  });

  if (!existingPrompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  // Remove existing associations
  await prisma.promptOrganization.deleteMany({
    where: { promptId }
  });

  // Create new associations
  if (organizationIds.length > 0) {
    await prisma.promptOrganization.createMany({
      data: organizationIds.map(orgId => ({
        promptId,
        organizationId: orgId
      }))
    });
  }

  responseHandler.success(res, 'Prompt assigned to organizations successfully');
});

const deletePrompt = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existingPrompt = await prisma.prompt.findUnique({
    where: { id }
  });

  if (!existingPrompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  await prisma.prompt.delete({
    where: { id }
  });

  responseHandler.success(res, 'Prompt deleted successfully');
});

const togglePromptStatus = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { promptId } = req.body;

  const existingPrompt = await prisma.prompt.findUnique({
    where: { id: promptId }
  });

  if (!existingPrompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  const prompt = await prisma.prompt.update({
    where: { id: promptId },
    data: { isActive: !existingPrompt.isActive }
  });

  const status = prompt.isActive ? 'activated' : 'deactivated';
  responseHandler.success(res, `Prompt ${status} successfully`, { prompt });
});

const getPromptCategories = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const categories = Object.values(PromptCategory);
  responseHandler.success(res, 'Categories retrieved successfully', { categories });
});

const getPromptStats = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const totalPrompts = await prisma.prompt.count();
  const activePrompts = await prisma.prompt.count({ where: { isActive: true } });
  const systemPrompts = await prisma.prompt.count({ where: { isSystem: true } });
  const globalPrompts = await prisma.prompt.count({ where: { isGlobal: true } });
  
  const categoryStats = await prisma.prompt.groupBy({
    by: ['category'],
    _count: { category: true }
  });

  const totalUsage = await prisma.prompt.aggregate({
    _sum: { usageCount: true }
  });

  const organizationPromptStats = await prisma.promptOrganization.groupBy({
    by: ['organizationId'],
    _count: { promptId: true }
  });

  const stats = {
    totalPrompts,
    activePrompts,
    inactivePrompts: totalPrompts - activePrompts,
    systemPrompts,
    userPrompts: totalPrompts - systemPrompts,
    globalPrompts,
    organizationSpecificPrompts: totalPrompts - globalPrompts,
    totalUsage: totalUsage._sum.usageCount || 0,
    categoryStats,
    organizationPromptStats
  };

  responseHandler.success(res, 'Prompt statistics retrieved successfully', { stats });
});

const duplicatePrompt = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existingPrompt = await prisma.prompt.findUnique({
    where: { id },
    include: {
      promptOrganizations: true
    }
  });

  if (!existingPrompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  const { id: _, createdAt, updatedAt, usageCount, promptOrganizations, ...promptData } = existingPrompt;

  const duplicatedPrompt = await prisma.prompt.create({
    data: {
      ...promptData,
      title: `${promptData.title} (Copy)`,
      usageCount: 0,
      version: '1.0'
    }
  });

  // Duplicate organization associations
  if (promptOrganizations.length > 0) {
    await prisma.promptOrganization.createMany({
      data: promptOrganizations.map(po => ({
        promptId: duplicatedPrompt.id,
        organizationId: po.organizationId
      }))
    });
  }

  responseHandler.success(res, 'Prompt duplicated successfully', { prompt: duplicatedPrompt });
});

export {
  getAllPrompts,
  getPromptsForUser,
  getPromptById,
  createPrompt,
  updatePrompt,
  deletePrompt,
  togglePromptStatus,
  getPromptCategories,
  getPromptStats,
  duplicatePrompt,
  assignPromptToOrganizations
};