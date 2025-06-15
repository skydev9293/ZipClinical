import OpenAI from 'openai';
import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessageParam,
  ChatCompletionCreateParams
} from 'openai/resources/chat/completions';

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

const DEEP_SEEKER_API_KEY = process.env.DEEP_SEEKER_API_KEY!;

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
    text: 'gpt-4',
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

  constructor(config: DeepAIConfig = openAIConfig) {
    if (!DEEP_SEEKER_API_KEY) {
      throw new Error('DEEP SEEKER API key is required');
    }

    this.client = new OpenAI({
      baseURL: 'https://api.deepseek.com',
      apiKey: DEEP_SEEKER_API_KEY
    });

    this.config = config;
  }

  async generateReport(
    prompt: string,
    options: ReportGenerationOptions = {}
  ): Promise<string> {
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

      const params: ChatCompletionCreateParamsNonStreaming = {
        model: options.model || this.config.defaultModels.text,
        messages,
        max_tokens: options.maxTokens || this.config.defaultSettings.maxTokens,
        temperature: options.temperature ?? this.config.defaultSettings.temperature,
      };

      const completion = await this.client.chat.completions.create(params);

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content generated from OpenAI');
      }

      return content;
    } catch (error) {
      throw new Error(`Report generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async generateStreamingReport(
    prompt: string,
    options: ReportGenerationOptions = {}
  ): Promise<AsyncIterable<string>> {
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

      const params: ChatCompletionCreateParams = {
        model: options.model || this.config.defaultModels.text,
        messages,
        max_tokens: options.maxTokens || this.config.defaultSettings.maxTokens,
        temperature: options.temperature ?? this.config.defaultSettings.temperature,
        stream: true,
      };

      const stream = await this.client.chat.completions.create(params);

      return this.processStream(stream);
    } catch (error) {
      throw new Error(`Streaming report generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async* processStream(stream: any): AsyncIterable<string> {
    try {
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield content;
        }
      }
    } catch (error) {
      throw new Error(`Stream processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async extractImageCaption(
    imageUrl: string,
    options: ImageCaptionOptions = {}
  ): Promise<string> {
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

      const params: ChatCompletionCreateParamsNonStreaming = {
        model: options.model || this.config.defaultModels.vision,
        messages,
        max_tokens: options.maxTokens || 500,
      };

      const completion = await this.client.chat.completions.create(params);

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No caption generated from OpenAI');
      }

      return content;
    } catch (error) {
      throw new Error(`Image caption extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async extractImageCaptionFromBase64(
    base64Image: string,
    mimeType: string = 'image/jpeg',
    options: ImageCaptionOptions = {}
  ): Promise<string> {
    const dataUrl = `data:${mimeType};base64,${base64Image}`;
    return this.extractImageCaption(dataUrl, options);
  }

  async generateChatCompletion(
    messages: ChatCompletionMessageParam[],
    options: Partial<ChatCompletionCreateParamsNonStreaming> = {}
  ): Promise<string> {
    try {
      const params: ChatCompletionCreateParamsNonStreaming = {
        model: this.config.defaultModels.text,
        messages,
        max_tokens: this.config.defaultSettings.maxTokens,
        temperature: this.config.defaultSettings.temperature,
        ...options,
      };

      const completion = await this.client.chat.completions.create(params);

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content generated from OpenAI');
      }

      return content;
    } catch (error) {
      throw new Error(`Chat completion failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
}

export const deepAIService = new DeepAIService();
export { DeepAIService, DeepAIConfig, ReportGenerationOptions, ImageCaptionOptions };