import { Request, Response } from 'express';
import { PrismaClient, PromptCategory } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { openAIService } from '../utils/openai';
import { deepAIService, DeepAIService } from '../utils/deekseep';

declare global {
  namespace Express {
    interface Request {
      processedFiles?: {
        contents: string[];
        originalFiles: { originalname: string; mimetype: string }[];
      };
    }
  }
}

const prisma = new PrismaClient();

interface GenerateReportRequest {
  promptId: string;
  userPrompt: string;
  type?: number; // 1 for OpenAI, 0 for DeepAI
}

interface PromptTreeNode {
  category: PromptCategory;
  prompts: {
    id: string;
    title: string;
    description: string | null;
    tags: string[];
    version: string;
    usageCount: number;
  }[];
}

const getPromptsTree = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const prompts = await prisma.prompt.findMany({
    where: {
      isActive: true
    },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      tags: true,
      version: true,
      usageCount: true
    },
    orderBy: [
      { category: 'asc' },
      { title: 'asc' }
    ]
  });

  const promptTree: PromptTreeNode[] = [];
  const categoryMap = new Map<PromptCategory, PromptTreeNode>();

  prompts.forEach(prompt => {
    if (!categoryMap.has(prompt.category)) {
      const node: PromptTreeNode = {
        category: prompt.category,
        prompts: []
      };
      categoryMap.set(prompt.category, node);
      promptTree.push(node);
    }

    categoryMap.get(prompt.category)!.prompts.push({
      id: prompt.id,
      title: prompt.title,
      description: prompt.description,
      tags: prompt.tags,
      version: prompt.version,
      usageCount: prompt.usageCount
    });
  });

  responseHandler.success(res, 'Prompts tree retrieved successfully', { promptTree });
});

const getPromptById = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { promptId } = req.params;

  const prompt = await prisma.prompt.findUnique({
    where: {
      id: promptId,
      isActive: true
    },
    select: {
      id: true,
      title: true,
      content: true,
      description: true,
      category: true,
      tags: true,
      version: true,
      usageCount: true
    }
  });

  if (!prompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  responseHandler.success(res, 'Prompt retrieved successfully', { prompt });
});

const generateReport = catchAsync(async (req: Request<{}, {}, GenerateReportRequest>, res: Response): Promise<void> => {
  const { promptId, userPrompt, type = 1 } = req.body;
  console.log('body', req.body);
  const prompt = await prisma.prompt.findUnique({
    where: {
      id: promptId,
      isActive: true
    }
  });

  if (!prompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  try {
    let fullPrompt = `${prompt.content}\n\nUser Input:\n${userPrompt}`;

    if (req.processedFiles && req.processedFiles.contents.length > 0) {
      fullPrompt += `\n\nAttached Files:\n${req.processedFiles.contents.join('\n\n')}`;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');

    res.setHeader('X-Accel-Buffering', 'no');

    res.write('');

    let stream;
    if (type) {
      stream = await openAIService.generateStreamingReport(fullPrompt, {
        temperature: 0.7,
        maxTokens: 2000
      });
    } else {
      stream = await deepAIService.generateStreamingReport(fullPrompt, {
        temperature: 0.7,
        maxTokens: 2000
      });
    }

    for await (const chunk of stream) {
      if (chunk) {
        res.write(chunk);
        (res as any).flush?.();
      }
    }

    res.end();

    prisma.prompt.update({
      where: { id: promptId },
      data: { usageCount: { increment: 1 } }
    }).catch(error => {
      console.error('Error updating prompt usage count:', error);
    });

  } catch (error) {
    console.error('Error generating report:', error);

    if (!res.headersSent) {
      responseHandler.error(res, 'Failed to generate report');
    } else {
      res.write('\n\n[Error: Failed to generate report]');
      res.end();
    }
  }
});

const generateNonStreamingReport = catchAsync(async (req: Request<{}, {}, GenerateReportRequest>, res: Response): Promise<void> => {
  const { promptId, userPrompt, type = 1 } = req.body;
  console.log(req.body);

  const prompt = await prisma.prompt.findUnique({
    where: {
      id: promptId,
      isActive: true
    }
  });

  if (!prompt) {
    return responseHandler.notFound(res, 'Prompt not found');
  }

  try {
    let fullPrompt = `${prompt.content}\n\nUser Input:\n${userPrompt}`;

    if (req.processedFiles && req.processedFiles.contents.length > 0) {
      fullPrompt += `\n\nAttached Files:\n${req.processedFiles.contents.join('\n\n')}`;
    }

    let report;
    if(type) {
      report = await openAIService.generateReport(fullPrompt, {
        temperature: 0.7,
        maxTokens: 2000
      });
    } else {
      report = await deepAIService.generateReport(fullPrompt, {
        temperature: 0.7,
        maxTokens: 2000
      });
    }
    await prisma.prompt.update({
      where: { id: promptId },
      data: { usageCount: { increment: 1 } }
    });

    responseHandler.success(res, 'Report generated successfully', { report });

  } catch (error) {
    console.error('Error generating report:', error);
    responseHandler.error(res, 'Failed to generate report');
  }
});

const extractImageCaption = catchAsync(async (req: Request, res: Response): Promise<void> => {
  if (!req.processedFiles || req.processedFiles.contents.length === 0) {
    return responseHandler.badRequest(res, 'No image file provided or file processing failed');
  }

  const caption = req.processedFiles.contents[0];
  const originalFile = req.processedFiles.originalFiles[0];

  if (!originalFile || !originalFile.mimetype.startsWith('image/')) {
    return responseHandler.badRequest(res, 'File must be an image');
  }

  responseHandler.success(res, 'Image caption extracted successfully', {
    caption,
    filename: originalFile.originalname
  });
});

export {
  getPromptsTree,
  getPromptById,
  generateReport,
  generateNonStreamingReport,
  extractImageCaption
};