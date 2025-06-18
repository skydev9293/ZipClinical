import { form } from 'framer-motion/client'
import { apiClient } from '../client'

export interface Prompt {
  id: string
  title: string
  content: string
  description: string | null
  category: string
  tags: string[]
  version: string
  usageCount: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface PromptTreeNode {
  category: string
  prompts: {
    id: string
    title: string
    description: string | null
    tags: string[]
    version: string
    usageCount: number
  }[]
}

export interface GenerateReportData {
  promptId: string
  userPrompt: string
  type?: number // 1 for OpenAI, 0 for DeepAI
  conversationHistory?: { role: 'user' | 'assistant'; content: string }[]
}

export interface GenerateReportOptions {
  temperature?: number
  maxTokens?: number
}

export interface StreamChunk {
  content: string
  done: boolean
}

export interface ReportResponse {
  report: string
}

export interface ImageCaptionResponse {
  caption: string
  filename: string
}

export interface MedicalCode {
  type: 'ICD-10' | 'CPT' | 'E/M'
  code: string
  description: string
}

export interface ExtractedCodes {
  icd10Codes: MedicalCode[]
  cptCodes: MedicalCode[]
  emCode: MedicalCode | null
}

export interface ExtractCodesResponse {
  extractedCodes: ExtractedCodes
}

export interface EnhancedReportResponse {
  report: string
  extractedCodes: ExtractedCodes
}

export class OpenAIService {
  async getPromptsTree(): Promise<PromptTreeNode[]> {
    const response = await apiClient.get<{ promptTree: PromptTreeNode[] }>('/openai/prompts/tree')
    return response.data!.promptTree
  }

  async getPromptById(promptId: string): Promise<Prompt> {
    const response = await apiClient.get<{ prompt: Prompt }>(`/openai/prompts/${promptId}`)
    return response.data!.prompt
  }

  async generateReport(data: GenerateReportData, files?: File[]): Promise<EnhancedReportResponse> {
    const formData = new FormData()
    formData.append('promptId', data.promptId)
    formData.append('userPrompt', data.userPrompt)
    
    if (data.type !== undefined) {
      formData.append('type', data.type.toString())
    }
    
    if (data.conversationHistory) {
      formData.append('conversationHistory', JSON.stringify(data.conversationHistory))
    }
    
    if (files && files.length > 0) {
      files.forEach(file => {
        formData.append('files', file)
      })
    }

    const response = await apiClient.post<EnhancedReportResponse>('/openai/generate', formData)
    return response.data!
  }

  async extractMedicalCodes(content: string): Promise<ExtractedCodes> {
    const response = await apiClient.post<ExtractCodesResponse>('/openai/extract-codes', {
      content
    })
    return response.data!.extractedCodes
  }

  async generateStreamingReport(
    data: GenerateReportData, 
    files?: File[],
    onChunk?: (chunk: string) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const formData = new FormData()
    formData.append('promptId', data.promptId)
    formData.append('userPrompt', data.userPrompt)
    if (data.type !== undefined) {
      formData.append('type', data.type.toString())
    }

    if (data.conversationHistory) {
      formData.append('conversationHistory', JSON.stringify(data.conversationHistory))
    }

    if (files && files.length > 0) {
      files.forEach(file => {
        formData.append('files', file)
      })
    }

    try {
      const reader = await apiClient.postStream('/openai/generate/stream', formData, signal)
      const decoder = new TextDecoder()
      
      while (true) {
        const { done, value } = await reader.read()
        
        if (done) {
          break
        }
        
        if (signal?.aborted) {
          reader.cancel()
          throw new Error('Request aborted')
        }
        
        const chunk = decoder.decode(value, { stream: true })
        if (onChunk && chunk) {
          onChunk(chunk)
        }
      }
    } catch (error) {
      if (signal?.aborted) {
        throw new Error('Request was cancelled')
      }
      console.error('Error in streaming:', error)
      throw error
    }
  }

  async generateReportWithRetry(
    data: GenerateReportData,
    files?: File[],
    maxRetries: number = 3
  ): Promise<EnhancedReportResponse> {
    let lastError: Error | null = null
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.generateReport(data, files)
      } catch (error) {
        lastError = error as Error
        console.warn(`Generate report attempt ${attempt} failed:`, error)
        
        if (attempt === maxRetries) {
          throw lastError
        }
        
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000))
      }
    }
    
    throw lastError
  }

  async validatePrompt(promptId: string): Promise<boolean> {
    try {
      await this.getPromptById(promptId)
      return true
    } catch (error) {
      console.error('Prompt validation failed:', error)
      return false
    }
  }

  async getPromptsByCategory(category: string): Promise<Prompt[]> {
    const promptTree = await this.getPromptsTree()
    const categoryNode = promptTree.find(node => node.category === category)
    
    if (!categoryNode) {
      return []
    }

    const prompts = await Promise.all(
      categoryNode.prompts.map(prompt => this.getPromptById(prompt.id))
    )
    
    return prompts
  }

  async getPopularPrompts(limit: number = 10): Promise<Prompt[]> {
    const promptTree = await this.getPromptsTree()
    const allPrompts = promptTree.flatMap(node => node.prompts)
    
    const popularPrompts = allPrompts
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, limit)

    const prompts = await Promise.all(
      popularPrompts.map(prompt => this.getPromptById(prompt.id))
    )
    
    return prompts
  }

  async incrementPromptUsage(promptId: string): Promise<void> {
    try {
      await apiClient.post(`/openai/prompts/${promptId}/increment-usage`)
    } catch (error) {
      console.error('Failed to increment prompt usage:', error)
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  validateFileType(file: File, allowedTypes: string[] = ['image/*', 'application/pdf', 'text/*']): boolean {
    return allowedTypes.some(type => {
      if (type.endsWith('/*')) {
        return file.type.startsWith(type.slice(0, -2))
      }
      return file.type === type
    })
  }

  getFileIcon(file: File): string {
    if (file.type.startsWith('image/')) return '🖼️'
    if (file.type.includes('pdf')) return '📄'
    if (file.type.includes('document') || file.type.includes('word')) return '📝'
    if (file.type.includes('spreadsheet') || file.type.includes('excel')) return '📊'
    if (file.type.includes('text')) return '📄'
    return '📎'
  }
}

export const openaiService = new OpenAIService()