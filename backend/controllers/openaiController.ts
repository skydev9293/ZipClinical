import { Request, Response } from 'express';
import { PrismaClient, PromptCategory } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { openAIService } from '../utils/openai';
import { deepAIService, DeepAIService } from '../utils/deekseek';
import { AuthenticatedUser } from '../types/auth';
import { extractCodesWithAI } from '../utils/codeExtractor';

declare global {
  namespace Express {
    interface Request {
      processedFiles?: {
        contents: string[];
        originalFiles: { originalname: string; mimetype: string }[];
      };
      user?: AuthenticatedUser | undefined;
    }
  }
}

const prisma = new PrismaClient();

interface GenerateReportRequest {
  promptId: string;
  userPrompt: string;
  type?: number;
  conversationHistory?: { role: 'user' | 'assistant'; content: string }[];
}

interface ExtractCodesRequest {
  content: string;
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
  const userId = req.user?.userId;

  if (!userId) {
    return responseHandler.unauthorized(res, 'User not authenticated');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user) {
    return responseHandler.notFound(res, 'User not found');
  }

  const whereClause: any = {
    isActive: true,
    OR: [
      { isGlobal: true },
      ...((user as any).organizationId ? [{
        promptOrganizations: {
          some: {
            organizationId: (user as any).organizationId
          }
        }
      }] : [])
    ]
  };

  const prompts = await prisma.prompt.findMany({
    where: whereClause,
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
  const userId = req.user?.userId;

  if (!userId) {
    return responseHandler.unauthorized(res, 'User not authenticated');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user) {
    return responseHandler.notFound(res, 'User not found');
  }

  // Build where clause to check if user can access this prompt
  const whereClause: any = {
    id: promptId,
    isActive: true,
    OR: [
      { isGlobal: true },
      ...((user as any).organizationId ? [{
        promptOrganizations: {
          some: {
            organizationId: (user as any).organizationId
          }
        }
      }] : [])
    ]
  };

  const prompt = await prisma.prompt.findFirst({
    where: whereClause
  });

  if (!prompt) {
    return responseHandler.notFound(res, 'Prompt not found or access denied');
  }

  responseHandler.success(res, 'Prompt retrieved successfully', { prompt });
});

const generateReport = catchAsync(async (req: Request<{}, {}, GenerateReportRequest>, res: Response): Promise<void> => {
  const { promptId, userPrompt, type = "1" } = req.body;
  let conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [];
  console.log('conversationHistory', req.body.conversationHistory);
  // Parse conversationHistory from FormData if it exists
  if (req.body.conversationHistory) {
    try {
      conversationHistory = typeof req.body.conversationHistory === 'string' 
        ? JSON.parse(req.body.conversationHistory) 
        : req.body.conversationHistory;
    } catch (error) {
      console.error('Error parsing conversation history:', error);
      conversationHistory = [];
    }
  }
  if (!req.user?.userId) {
    return responseHandler.unauthorized(res, 'User authentication required');
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.userId }
  });

  if (!user) {
    return responseHandler.notFound(res, 'User not found');
  }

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
    let fullPrompt = `${prompt.content}`;

    // Add conversation history if available
    if (conversationHistory.length > 0) {
      fullPrompt += `\n\nPrevious Conversation:\n`;
      conversationHistory.forEach((message, index) => {
        fullPrompt += `${message.role === 'user' ? 'Human' : 'Assistant'}: ${message.content}\n`;
      });
    }

    fullPrompt += `\n\nUser Input:\n${userPrompt}`;

    if (req.processedFiles && req.processedFiles.contents.length > 0) {
      fullPrompt += `\n\nAttached Files:\n${req.processedFiles.contents.join('\n\n')}`;
    }

    const usageContext = {
      userId: req.user?.userId,
      promptId: prompt.id,
      promptTitle: prompt.title
    };

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');
    res.setHeader('X-Accel-Buffering', 'no');

    res.write('');

    let stream;
    if (String(type) === '0') {
      stream = await deepAIService.generateStreamingReport(fullPrompt, usageContext, {
        temperature: prompt.temperature || 0.7,
        maxTokens: 2000
      });
    } else {
      stream = await openAIService.generateStreamingReport(fullPrompt, usageContext, {
        temperature: prompt.temperature || 0.7,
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
  let conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [];
  
  if (req.body.conversationHistory) {
    try {
      conversationHistory = typeof req.body.conversationHistory === 'string' 
        ? JSON.parse(req.body.conversationHistory) 
        : req.body.conversationHistory;
    } catch (error) {
      console.error('Error parsing conversation history:', error);
      conversationHistory = [];
    }
  }

  if (!req.user?.userId) {
    return responseHandler.unauthorized(res, 'User authentication required');
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.userId }
  });

  if (!user) {
    return responseHandler.notFound(res, 'User not found');
  }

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
    let fullPrompt = `${prompt.content}`;

    if (conversationHistory.length > 0) {
      fullPrompt += `\n\nPrevious Conversation:\n`;
      conversationHistory.forEach((message, index) => {
        fullPrompt += `${message.role === 'user' ? 'Human' : 'Assistant'}: ${message.content}\n`;
      });
    }

    fullPrompt += `\n\nUser Input:\n${userPrompt}`;

    if (req.processedFiles && req.processedFiles.contents.length > 0) {
      fullPrompt += `\n\nAttached Files:\n${req.processedFiles.contents.join('\n\n')}`;
    }

    const usageContext = {
      userId: req.user.userId,
      promptId: prompt.id,
      promptTitle: prompt.title
    };

    let report;
    if (type) {
      report = await openAIService.generateReport(fullPrompt, usageContext, {
        temperature: prompt.temperature || 0.7,
        maxTokens: 2000
      });
    } else {
      report = await deepAIService.generateReport(fullPrompt, usageContext, {
        temperature: prompt.temperature || 0.7,
        maxTokens: 2000
      });
    }

    await prisma.prompt.update({
      where: { id: promptId },
      data: { usageCount: { increment: 1 } }
    });

    // Extract medical codes from the generated report
    const extractedCodes = await extractCodesWithAI(report, req.user.userId);

    responseHandler.success(res, 'Report generated successfully', { 
      report,
      extractedCodes 
    });

  } catch (error) {
    console.error('Error generating report:', error);
    responseHandler.error(res, 'Failed to generate report');
  }
});

const extractMedicalCodes = catchAsync(async (req: Request<{}, {}, ExtractCodesRequest>, res: Response): Promise<void> => {
  const { content } = req.body;
  
  if (!req.user?.userId) {
    return responseHandler.unauthorized(res, 'User authentication required');
  }

  if (!content || !content.trim()) {
    return responseHandler.badRequest(res, 'Content is required for code extraction');
  }

  try {
    const extractedCodes = await extractCodesWithAI(content, req.user.userId);
    responseHandler.success(res, 'Medical codes extracted successfully', { extractedCodes });
  } catch (error) {
    console.error('Error extracting medical codes:', error);
    responseHandler.error(res, 'Failed to extract medical codes');
  }
});

const extractImageCaption = catchAsync(async (req: Request, res: Response): Promise<void> => {
  if (!req.user?.userId) {
    return responseHandler.unauthorized(res, 'User authentication required');
  }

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

const getUserUsageStats = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { startDate, category } = req.query;
  console.log(req.query);
  let start: Date | undefined;

  if (startDate) {
    start = new Date(startDate as string);
  }

  try {
    const whereClause: any = {};

    if (id) {
      whereClause.userId = id;
    }

    if (start) {
      whereClause.createdAt = {};
      if (start) whereClause.createdAt.gte = start;
    }

    if (category && category !== 'all') {
      whereClause.prompt = {
        category: category as string
      };
    }

    const [totalStats, detailedUsage] = await Promise.all([
      prisma.apiUsage.aggregate({
        where: whereClause,
        _sum: {
          totalTokens: true,
          totalCost: true,
          inputTokens: true,
          outputTokens: true
        },
        _count: {
          id: true
        },
        _avg: {
          responseTime: true
        }
      }),
      prisma.apiUsage.findMany({
        where: whereClause,
        take: 10,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          },
          prompt: {
            select: {
              id: true,
              title: true,
              category: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
      })
    ]);

    const stats = {
      summary: {
        totalRequests: totalStats._count.id,
        totalTokens: totalStats._sum.totalTokens || 0,
        totalCost: totalStats._sum.totalCost || 0,
        inputTokens: totalStats._sum.inputTokens || 0,
        outputTokens: totalStats._sum.outputTokens || 0,
        averageResponseTime: totalStats._avg.responseTime || 0
      },
      usageStats: detailedUsage.map(usage => ({
        id: usage.id,
        promptId: usage.promptId,
        promptTitle: usage.prompt.title,
        category: usage.prompt.category,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        outputContet: usage.outputContent,
        model: usage.model,
        totalTokens: usage.totalTokens,
        cost: usage.totalCost,
        responseTime: usage.responseTime,
        createdAt: usage.createdAt,
        prompt: {
          title: usage.prompt.title,
          category: usage.prompt.category
        }
      }))
    };

    responseHandler.success(res, 'Usage statistics retrieved successfully', stats);
  } catch (error) {
    console.error('Error retrieving usage stats:', error);
    responseHandler.error(res, 'Failed to retrieve usage statistics');
  }
});

const getAllUsageStats = catchAsync(async (req: Request, res: Response): Promise<void> => {
  if (!req.user?.userId) {
    return responseHandler.unauthorized(res, 'User authentication required');
  }

  const { startDate, endDate, userId } = req.query;

  let start: Date | undefined;
  let end: Date | undefined;

  if (startDate) {
    start = new Date(startDate as string);
  }

  if (endDate) {
    end = new Date(endDate as string);
  }

  try {
    const whereClause: any = {};

    if (userId) {
      whereClause.userId = userId as string;
    }

    if (start || end) {
      whereClause.createdAt = {};
      if (start) whereClause.createdAt.gte = start;
      if (end) whereClause.createdAt.lte = end;
    }

    const [totalStats, detailedUsage] = await Promise.all([
      prisma.apiUsage.aggregate({
        where: whereClause,
        _sum: {
          totalTokens: true,
          totalCost: true,
          inputTokens: true,
          outputTokens: true
        },
        _count: {
          id: true
        },
        _avg: {
          responseTime: true
        }
      }),
      prisma.apiUsage.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          },
          prompt: {
            select: {
              id: true,
              title: true,
              category: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: 10
      })
    ]);

    const stats = {
      summary: {
        totalRequests: totalStats._count.id,
        totalTokens: totalStats._sum.totalTokens || 0,
        totalCost: totalStats._sum.totalCost || 0,
        inputTokens: totalStats._sum.inputTokens || 0,
        outputTokens: totalStats._sum.outputTokens || 0,
        averageResponseTime: totalStats._avg.responseTime || 0
      },
      recentUsage: detailedUsage
    };

    responseHandler.success(res, 'All usage statistics retrieved successfully', { stats });
  } catch (error) {
    console.error('Error retrieving all usage stats:', error);
    responseHandler.error(res, 'Failed to retrieve usage statistics');
  }
});

export {
  getPromptsTree,
  getPromptById,
  generateReport,
  generateNonStreamingReport,
  extractMedicalCodes,
  extractImageCaption,
  getUserUsageStats,
  getAllUsageStats
};