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
    responseTime?: number,
    outputContent?: string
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
          responseTime,
          outputContent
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
      inputTokens = this.estimateTokens(messages.map(m => typeof m.content === 'string' ? m.content : '').join(' '));
      const params: ChatCompletionCreateParamsNonStreaming = {
        model,
        messages,
        max_tokens: options.maxTokens || this.config.defaultSettings.maxTokens,
        temperature: options.temperature ?? this.config.defaultSettings.temperature,
      };

      const completion = await this.client.chat.completions.create(params);

      const content = completion.choices[0]?.message?.content;
      console.log('Generated content:', content);
      if (!content) {
        throw new Error('No content generated from DeepSeek');
      }

      outputTokens = completion.usage?.completion_tokens || this.estimateTokens(content);
      inputTokens = completion.usage?.prompt_tokens || inputTokens;
      success = true;

      const responseTime = Date.now() - startTime;
      await this.trackUsage(usageContext, model, inputTokens, outputTokens, success, undefined, responseTime, content);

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
      
      const params: ChatCompletionCreateParams = {
        model,
        messages,
        max_tokens: options.maxTokens || this.config.defaultSettings.maxTokens,
        temperature: options.temperature ?? this.config.defaultSettings.temperature,
        stream: true,
      };
      
      const stream = await this.client.chat.completions.create(params);
      inputTokens = this.estimateTokens(messages.map(m => typeof m.content === 'string' ? m.content : '').join(' '));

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
      // FIXED: Pass the accumulated content
      await this.trackUsage(usageContext, model, inputTokens, outputTokens, success, undefined, responseTime, accumulatedContent);
    } catch (error) {
      const responseTime = Date.now() - startTime;
      errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (outputTokens === 0) {
        outputTokens = this.estimateTokens(accumulatedContent);
      }

      await this.trackUsage(usageContext, model, inputTokens, outputTokens, success, errorMessage, responseTime, accumulatedContent);
      throw new Error(`Stream processing failed: ${errorMessage}`);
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
}

export const deepAIService = new DeepAIService();
export { DeepAIService, DeepAIConfig, ReportGenerationOptions, UsageContext };