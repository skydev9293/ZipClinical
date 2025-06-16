import OpenAI from 'openai';
import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessageParam,
  ChatCompletionCreateParams
} from 'openai/resources/chat/completions';
import { PrismaClient } from '@prisma/client';

interface ReportGenerationOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  customPrompt?: string;
}

interface ImageCaptionOptions {
  model?: string;
  maxTokens?: number;
  detail?: 'low' | 'high' | 'auto';
  customPrompt?: string;
}

interface DeepAIConfig {
  globalPrompts: {
    reportGeneration: string;
    imageCaption: string;
  };
  defaultModels: {
    text: string;
    vision: string;
  };
  defaultSettings: {
    maxTokens: number;
    temperature: number;
  };
}

interface UsageContext {
  userId: string;
  promptId: string;
  promptTitle: string;
}

interface TokenPricing {
  [model: string]: {
    input: number;
    output: number;
  };
}

const DEEP_SEEKER_API_KEY = process.env.DEEP_SEEKER_API_KEY!;

const DEEPSEEK_TOKEN_PRICING: TokenPricing = {
  'deepseek-reasoner': {
    input: 0.55 / 1000000,
    output: 2.19 / 1000000
  },
  'deepseek-chat': {
    input: 0.14 / 1000000,
    output: 0.28 / 1000000
  },
  'deepseek-coder': {
    input: 0.14 / 1000000,
    output: 0.28 / 1000000
  },
  'gpt-4o-mini': {
    input: 0.15 / 1000000,
    output: 0.60 / 1000000
  }
};

const openAIConfig: DeepAIConfig = {
  globalPrompts: {
    reportGeneration: `You are a professional report writer. Generate comprehensive, well-structured reports based on the provided information. 
    Structure your response with clear headings, bullet points where appropriate, and actionable insights. 
    Maintain a professional tone and ensure accuracy in all statements.`,

    imageCaption: `Analyze the provided image and generate a detailed, accurate caption. 
    Focus on describing the main subjects, actions, setting, and any notable details. 
    Keep the caption concise but informative, suitable for accessibility purposes.`
  },
  defaultModels: {
    text: 'deepseek-reasoner',
    vision: 'gpt-4o-mini'
  },
  defaultSettings: {
    maxTokens: 2000,
    temperature: 0.7
  }
};

class DeepAIService {
  private client: OpenAI;
  private config: DeepAIConfig;
  private prisma: PrismaClient;

  constructor(config: DeepAIConfig = openAIConfig) {
    if (!DEEP_SEEKER_API_KEY) {
      throw new Error('DEEP SEEKER API key is required');
    }

    this.client = new OpenAI({
      baseURL: 'https://api.deepseek.com',
      apiKey: DEEP_SEEKER_API_KEY
    });

    this.config = config;
    this.prisma = new PrismaClient();
  }

  private calculateCost(model: string, inputTokens: number, outputTokens: number): { inputCost: number; outputCost: number; totalCost: number } {
    const pricing = DEEPSEEK_TOKEN_PRICING[model] || DEEPSEEK_TOKEN_PRICING['deepseek-reasoner'];
    const inputCost = inputTokens * pricing.input;
    const outputCost = outputTokens * pricing.output;
    const totalCost = inputCost + outputCost;
    
    return { inputCost, outputCost, totalCost };
  }

  private async trackUsage(
    usageContext: UsageContext,
    model: string,
    inputTokens: number,
    outputTokens: number,
    success: boolean,
    errorMessage?: string,
    responseTime?: number
  ): Promise<void> {
    try {
      const { inputCost, outputCost, totalCost } = this.calculateCost(model, inputTokens, outputTokens);
      
      await this.prisma.apiUsage.create({
        data: {
          userId: usageContext.userId,
          promptId: usageContext.promptId,
          promptTitle: usageContext.promptTitle,
          model,
          inputTokens,
          outputTokens,
          totalTokens: inputTokens + outputTokens,
          inputCost,
          outputCost,
          totalCost,
          success,
          errorMessage,
          responseTime
        }
      });
    } catch (error) {
      console.error('Error tracking DeepSeek API usage:', error);
    }
  }

  async generateReport(
    prompt: string,
    usageContext: UsageContext,
    options: ReportGenerationOptions = {}
  ): Promise<string> {
    const startTime = Date.now();
    let inputTokens = 0;
    let outputTokens = 0;
    let success = false;
    let errorMessage: string | undefined;

    try {
      const messages: ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content: options.customPrompt || this.config.globalPrompts.reportGeneration
        },
        {
          role: 'user',
          content: prompt
        }
      ];

      const model = this.config.defaultModels.text;
      console.log("model", model);
      inputTokens = this.estimateTokens(messages.map(m => typeof m.content === 'string' ? m.content : '').join(' '));
      console.log('deepseek', messages);
      const params: ChatCompletionCreateParamsNonStreaming = {
        model,
        messages,
        max_tokens: options.maxTokens || this.config.defaultSettings.maxTokens,
        temperature: options.temperature ?? this.config.defaultSettings.temperature,
      };

      const completion = await this.client.chat.completions.create(params);

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content generated from DeepSeek');
      }

      outputTokens = completion.usage?.completion_tokens || this.estimateTokens(content);
      inputTokens = completion.usage?.prompt_tokens || inputTokens;
      success = true;

      const responseTime = Date.now() - startTime;
      await this.trackUsage(usageContext, model, inputTokens, outputTokens, success, undefined, responseTime);

      return content;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.trackUsage(usageContext, options.model || this.config.defaultModels.text, inputTokens, outputTokens, success, errorMessage, responseTime);
      throw new Error(`Report generation failed: ${errorMessage}`);
    }
  }

  async generateStreamingReport(
    prompt: string,
    usageContext: UsageContext,
    options: ReportGenerationOptions = {}
  ): Promise<AsyncIterable<string>> {
    const startTime = Date.now();
    let inputTokens = 0;
    let outputTokens = 0;
    let success = false;
    let errorMessage: string | undefined;

    try {
      const messages: ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content: options.customPrompt || this.config.globalPrompts.reportGeneration
        },
        {
          role: 'user',
          content: prompt
        }
      ];

      const model = options.model || this.config.defaultModels.text;
      inputTokens = this.estimateTokens(messages.map(m => typeof m.content === 'string' ? m.content : '').join(' '));

      const params: ChatCompletionCreateParams = {
        model,
        messages,
        max_tokens: options.maxTokens || this.config.defaultSettings.maxTokens,
        temperature: options.temperature ?? this.config.defaultSettings.temperature,
        stream: true,
      };

      const stream = await this.client.chat.completions.create(params);

      return this.processStreamWithTracking(stream, usageContext, model, inputTokens, startTime);
    } catch (error) {
      const responseTime = Date.now() - startTime;
      errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.trackUsage(usageContext, options.model || this.config.defaultModels.text, inputTokens, outputTokens, success, errorMessage, responseTime);
      throw new Error(`Streaming report generation failed: ${errorMessage}`);
    }
  }

  private async* processStreamWithTracking(
    stream: any, 
    usageContext: UsageContext, 
    model: string, 
    inputTokens: number, 
    startTime: number
  ): AsyncIterable<string> {
    let outputTokens = 0;
    let success = false;
    let errorMessage: string | undefined;
    let accumulatedContent = '';

    try {
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          accumulatedContent += content;
          yield content;
        }

        if (chunk.usage) {
          inputTokens = chunk.usage.prompt_tokens || inputTokens;
          outputTokens = chunk.usage.completion_tokens || outputTokens;
        }
      }

      if (outputTokens === 0) {
        outputTokens = this.estimateTokens(accumulatedContent);
      }

      success = true;
      const responseTime = Date.now() - startTime;
      await this.trackUsage(usageContext, model, inputTokens, outputTokens, success, undefined, responseTime);
    } catch (error) {
      const responseTime = Date.now() - startTime;
      errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (outputTokens === 0) {
        outputTokens = this.estimateTokens(accumulatedContent);
      }

      await this.trackUsage(usageContext, model, inputTokens, outputTokens, success, errorMessage, responseTime);
      throw new Error(`Stream processing failed: ${errorMessage}`);
    }
  }

  async extractImageCaption(
    imageUrl: string,
    usageContext: UsageContext,
    options: ImageCaptionOptions = {}
  ): Promise<string> {
    const startTime = Date.now();
    let inputTokens = 0;
    let outputTokens = 0;
    let success = false;
    let errorMessage: string | undefined;

    try {
      const messages: ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content: options.customPrompt || this.config.globalPrompts.imageCaption
        },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: options.detail || 'auto'
              }
            }
          ]
        }
      ];

      const model = options.model || this.config.defaultModels.vision;
      inputTokens = this.estimateTokens(options.customPrompt || this.config.globalPrompts.imageCaption) + 85;

      const params: ChatCompletionCreateParamsNonStreaming = {
        model,
        messages,
        max_tokens: options.maxTokens || 500,
      };

      const completion = await this.client.chat.completions.create(params);

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No caption generated from DeepSeek');
      }

      outputTokens = completion.usage?.completion_tokens || this.estimateTokens(content);
      inputTokens = completion.usage?.prompt_tokens || inputTokens;
      success = true;

      const responseTime = Date.now() - startTime;
      await this.trackUsage(usageContext, model, inputTokens, outputTokens, success, undefined, responseTime);

      return content;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.trackUsage(usageContext, options.model || this.config.defaultModels.vision, inputTokens, outputTokens, success, errorMessage, responseTime);
      throw new Error(`Image caption extraction failed: ${errorMessage}`);
    }
  }

  async extractImageCaptionFromBase64(
    base64Image: string,
    usageContext: UsageContext,
    mimeType: string = 'image/jpeg',
    options: ImageCaptionOptions = {}
  ): Promise<string> {
    const dataUrl = `data:${mimeType};base64,${base64Image}`;
    return this.extractImageCaption(dataUrl, usageContext, options);
  }

  async generateChatCompletion(
    messages: ChatCompletionMessageParam[],
    usageContext: UsageContext,
    options: Partial<ChatCompletionCreateParamsNonStreaming> = {}
  ): Promise<string> {
    const startTime = Date.now();
    let inputTokens = 0;
    let outputTokens = 0;
    let success = false;
    let errorMessage: string | undefined;

    try {
      const model = options.model || this.config.defaultModels.text;
      inputTokens = this.estimateTokens(messages.map(m => typeof m.content === 'string' ? m.content : '').join(' '));

      const params: ChatCompletionCreateParamsNonStreaming = {
        model,
        messages,
        max_tokens: this.config.defaultSettings.maxTokens,
        temperature: this.config.defaultSettings.temperature,
        ...options,
      };

      const completion = await this.client.chat.completions.create(params);

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content generated from DeepSeek');
      }

      outputTokens = completion.usage?.completion_tokens || this.estimateTokens(content);
      inputTokens = completion.usage?.prompt_tokens || inputTokens;
      success = true;

      const responseTime = Date.now() - startTime;
      await this.trackUsage(usageContext, model, inputTokens, outputTokens, success, undefined, responseTime);

      return content;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.trackUsage(usageContext, options.model || this.config.defaultModels.text, inputTokens, outputTokens, success, errorMessage, responseTime);
      throw new Error(`Chat completion failed: ${errorMessage}`);
    }
  }

  validateImageInput(input: string): { isValid: boolean; type: 'url' | 'base64' | 'unknown' } {
    try {
      new URL(input);
      return { isValid: true, type: 'url' };
    } catch {
      if (input.startsWith('data:image/')) {
        return { isValid: true, type: 'base64' };
      }

      if (/^[A-Za-z0-9+/]*={0,2}$/.test(input) && input.length % 4 === 0) {
        return { isValid: true, type: 'base64' };
      }

      return { isValid: false, type: 'unknown' };
    }
  }

  updateConfig(newConfig: Partial<DeepAIConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }

  truncateToTokenLimit(text: string, maxTokens: number): string {
    const estimatedTokens = this.estimateTokens(text);
    if (estimatedTokens <= maxTokens) {
      return text;
    }

    const ratio = maxTokens / estimatedTokens;
    const targetLength = Math.floor(text.length * ratio * 0.9);

    return text.substring(0, targetLength) + '...';
  }

  async getUserUsageStats(userId: string, startDate?: Date, endDate?: Date) {
    const whereClause: any = { 
      userId,
      model: {
        in: ['deepseek-reasoner', 'deepseek-chat', 'deepseek-coder']
      }
    };
    
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) whereClause.createdAt.gte = startDate;
      if (endDate) whereClause.createdAt.lte = endDate;
    }

    const [totalUsage, usageByModel, usageByPrompt] = await Promise.all([
      this.prisma.apiUsage.aggregate({
        where: whereClause,
        _sum: {
          totalTokens: true,
          totalCost: true
        },
        _count: {
          id: true
        }
      }),
      this.prisma.apiUsage.groupBy({
        by: ['model'],
        where: whereClause,
        _sum: {
          totalTokens: true,
          totalCost: true
        },
        _count: {
          id: true
        }
      }),
      this.prisma.apiUsage.groupBy({
        by: ['promptTitle'],
        where: whereClause,
        _sum: {
          totalTokens: true,
          totalCost: true
        },
        _count: {
          id: true
        }
      })
    ]);

    return {
      total: {
        requests: totalUsage._count.id,
        tokens: totalUsage._sum.totalTokens || 0,
        cost: totalUsage._sum.totalCost || 0
      },
      byModel: usageByModel.map(item => ({
        model: item.model,
        requests: item._count.id,
        tokens: item._sum.totalTokens || 0,
        cost: item._sum.totalCost || 0
      })),
      byPrompt: usageByPrompt.map(item => ({
        promptTitle: item.promptTitle,
        requests: item._count.id,
        tokens: item._sum.totalTokens || 0,
        cost: item._sum.totalCost || 0
      }))
    };
  }
}

export const deepAIService = new DeepAIService();
export { DeepAIService, DeepAIConfig, ReportGenerationOptions, ImageCaptionOptions, UsageContext };