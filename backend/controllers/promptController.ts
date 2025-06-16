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
}

interface UpdatePromptRequest extends CreatePromptRequest {
  id: string;
}

const getAllPrompts = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const prompts = await prisma.prompt.findMany({
    orderBy: [
      { isActive: 'desc' },
      { updatedAt: 'desc' }
    ]
  });

  responseHandler.success(res, 'Prompts retrieved successfully', { prompts });
});

const getPromptById = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const prompt = await prisma.prompt.findUnique({
    where: { id }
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
    tags = []
  } = req.body;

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
      tags
    }
  });

  responseHandler.success(res, 'Prompt created successfully', { prompt });
});

const updatePrompt = catchAsync(async (req: Request<{}, {}, UpdatePromptRequest>, res: Response): Promise<void> => {
  const { id, ...updateData } = req.body;

  const existingPrompt = await prisma.prompt.findUnique({
    where: { id }
  });

  if (!existingPrompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  const prompt = await prisma.prompt.update({
    where: { id },
    data: updateData
  });

  responseHandler.success(res, 'Prompt updated successfully', { prompt });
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
  
  const categoryStats = await prisma.prompt.groupBy({
    by: ['category'],
    _count: { category: true }
  });

  const totalUsage = await prisma.prompt.aggregate({
    _sum: { usageCount: true }
  });

  const stats = {
    totalPrompts,
    activePrompts,
    inactivePrompts: totalPrompts - activePrompts,
    systemPrompts,
    userPrompts: totalPrompts - systemPrompts,
    totalUsage: totalUsage._sum.usageCount || 0,
    categoryStats
  };

  responseHandler.success(res, 'Prompt statistics retrieved successfully', { stats });
});

const duplicatePrompt = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existingPrompt = await prisma.prompt.findUnique({
    where: { id }
  });

  if (!existingPrompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  const { id: _, createdAt, updatedAt, usageCount, ...promptData } = existingPrompt;

  const duplicatedPrompt = await prisma.prompt.create({
    data: {
      ...promptData,
      title: `${promptData.title} (Copy)`,
      usageCount: 0,
      version: '1.0'
    }
  });

  responseHandler.success(res, 'Prompt duplicated successfully', { prompt: duplicatedPrompt });
});

export {
  getAllPrompts,
  getPromptById,
  createPrompt,
  updatePrompt,
  deletePrompt,
  togglePromptStatus,
  getPromptCategories,
  getPromptStats,
  duplicatePrompt
};