interface Message {
  id: string;
  type: 'user' | 'ai';
  content: string;
  files?: any[];
  timestamp: Date;
  isStreaming?: boolean;
  isExtractingCodes?: boolean;
  extractedCodes?: any;
}

interface ConversationHistory {
  promptId: string;
  messages: Message[];
  lastUpdated: Date;
}

export class ConversationHistoryManager {
  private static readonly STORAGE_KEY = 'ai_conversations';
  private static readonly MAX_CONVERSATIONS = 50; // Limit to prevent localStorage overflow

  static saveConversation(promptId: string, messages: Message[]): void {
    try {
      const conversations = this.getAllConversations();
      
      // Update or add conversation
      const existingIndex = conversations.findIndex(conv => conv.promptId === promptId);
      const conversation: ConversationHistory = {
        promptId,
        messages: messages.map(msg => ({
          ...msg,
          timestamp: typeof msg.timestamp === 'string' ? new Date(msg.timestamp) : msg.timestamp
        })),
        lastUpdated: new Date()
      };

      if (existingIndex >= 0) {
        conversations[existingIndex] = conversation;
      } else {
        conversations.push(conversation);
      }

      // Keep only the most recent conversations
      conversations.sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime());
      const limitedConversations = conversations.slice(0, this.MAX_CONVERSATIONS);

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(limitedConversations));
    } catch (error) {
      console.error('Failed to save conversation to localStorage:', error);
    }
  }

  static loadConversation(promptId: string): Message[] {
    try {
      const conversations = this.getAllConversations();
      const conversation = conversations.find(conv => conv.promptId === promptId);
      
      if (conversation) {
        // Convert timestamp strings back to Date objects
        return conversation.messages.map(msg => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      }
      
      return [];
    } catch (error) {
      console.error('Failed to load conversation from localStorage:', error);
      return [];
    }
  }

  static clearConversation(promptId: string): void {
    try {
      const conversations = this.getAllConversations();
      const filteredConversations = conversations.filter(conv => conv.promptId !== promptId);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filteredConversations));
    } catch (error) {
      console.error('Failed to clear conversation from localStorage:', error);
    }
  }

  static clearAllConversations(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear all conversations from localStorage:', error);
    }
  }

  static hasConversation(promptId: string): boolean {
    try {
      const conversations = this.getAllConversations();
      return conversations.some(conv => conv.promptId === promptId && conv.messages.length > 0);
    } catch (error) {
      console.error('Failed to check conversation existence:', error);
      return false;
    }
  }

  static getConversationSummary(promptId: string): { messageCount: number; lastActivity: Date | null } {
    try {
      const conversations = this.getAllConversations();
      const conversation = conversations.find(conv => conv.promptId === promptId);
      
      if (conversation) {
        return {
          messageCount: conversation.messages.length,
          lastActivity: new Date(conversation.lastUpdated)
        };
      }
      
      return { messageCount: 0, lastActivity: null };
    } catch (error) {
      console.error('Failed to get conversation summary:', error);
      return { messageCount: 0, lastActivity: null };
    }
  }

  static formatConversationForAPI(messages: Message[]): { role: 'user' | 'assistant'; content: string }[] {
    return messages
      .filter(msg => msg.content && msg.content.trim() && !msg.isStreaming)
      .map(msg => ({
        role: msg.type === 'user' ? 'user' as const : 'assistant' as const,
        content: msg.content.trim()
      }))
      .slice(-20); // Only send last 20 messages to avoid context length issues
  }

  private static getAllConversations(): ConversationHistory[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const conversations = JSON.parse(stored) as ConversationHistory[];
        // Convert lastUpdated strings back to Date objects
        return conversations.map(conv => ({
          ...conv,
          lastUpdated: new Date(conv.lastUpdated)
        }));
      }
      return [];
    } catch (error) {
      console.error('Failed to parse conversations from localStorage:', error);
      return [];
    }
  }
} 