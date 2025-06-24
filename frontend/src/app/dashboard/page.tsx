"use client"

import React, { useState, useRef, useEffect } from 'react';
import { X, AlertCircle, Menu } from 'lucide-react';
import { openaiService, Prompt, PromptTreeNode, ExtractedCodes } from '../../lib/api/services/openai.service';
import { ConversationHistoryManager } from '../../lib/utils/conversationHistory';
import CategorySidebar from '../../components/CategorySidebar';
import ModuleGrid from '../../components/ModuleGrid';
import ChatHeader from '../../components/ChatHeader';
import ChatMessages from '../../components/ChatMessages';
import ChatInput from '../../components/ChatInput';

interface ChatFile {
  file: File;
  id: string;
  thumbnail?: string;
}

interface Message {
  id: string;
  type: 'user' | 'ai';
  content: string;
  files?: ChatFile[];
  timestamp: Date;
  isStreaming?: boolean;
  isExtractingCodes?: boolean;
  extractedCodes?: ExtractedCodes;
}

interface CategoryVisibility {
  [key: string]: boolean;
}

const AIAssistantPlatform: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState<string>('');
  const [attachedFiles, setAttachedFiles] = useState<ChatFile[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [promptCategories, setPromptCategories] = useState<PromptTreeNode[]>([]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [type, setType] = useState<number>(1); // 1 for Advanced AI, 0 for Smart AI
  const [showChat, setShowChat] = useState<boolean>(false);
  const [categoryVisibility, setCategoryVisibility] = useState<CategoryVisibility>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    fetchPromptCategories();
  }, []);

  // Initialize category visibility when promptCategories change
  useEffect(() => {
    if (promptCategories.length > 0) {
      const savedVisibility = localStorage.getItem('categoryVisibility');
      if (savedVisibility) {
        setCategoryVisibility(JSON.parse(savedVisibility));
      } else {
        // Default all categories to visible
        const defaultVisibility: CategoryVisibility = {};
        promptCategories.forEach(category => {
          defaultVisibility[category.category] = true;
        });
        setCategoryVisibility(defaultVisibility);
        localStorage.setItem('categoryVisibility', JSON.stringify(defaultVisibility));
      }
    }
  }, [promptCategories]);

  const saveCategoryVisibility = (newVisibility: CategoryVisibility) => {
    setCategoryVisibility(newVisibility);
    localStorage.setItem('categoryVisibility', JSON.stringify(newVisibility));
  };

  const toggleCategoryVisibility = (categoryName: string) => {
    const newVisibility = {
      ...categoryVisibility,
      [categoryName]: !categoryVisibility[categoryName]
    };
    saveCategoryVisibility(newVisibility);
  };

  const fetchPromptCategories = async (): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      const promptTree = await openaiService.getPromptsTree();
      setPromptCategories(promptTree);

      // Auto-select first category by default
      if (promptTree.length > 0 && !selectedCategory) {
        setSelectedCategory(promptTree[0].category);
      }
    } catch (error) {
      console.error('Error fetching prompt categories:', error);
      setError('Failed to load modules. Please try refreshing the page.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCategorySelect = (category: string): void => {
    setSelectedCategory(category);
    setSelectedPrompt(null);
    setShowChat(false);
    setMessages([]);
    setInputValue('');
    setAttachedFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleModuleSelect = async (promptId: string): Promise<void> => {
    try {
      setError(null);
      
      // Save current conversation before switching if there are messages
      if (selectedPrompt && messages.length > 0) {
        ConversationHistoryManager.saveConversation(selectedPrompt.id, messages);
      }
      
      const promptData = await openaiService.getPromptById(promptId);
      setSelectedPrompt(promptData);
      setShowChat(true);

      // Load conversation history for the new prompt
      const conversationHistory = ConversationHistoryManager.loadConversation(promptId);
      setMessages(conversationHistory);
      
      // Clear current input and files when switching prompts
      setInputValue('');
      setAttachedFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      // Update usage count
      setPromptCategories(prev =>
        prev.map(category => ({
          ...category,
          prompts: category.prompts.map(prompt =>
            prompt.id === promptId
              ? { ...prompt, usageCount: prompt.usageCount + 1 }
              : prompt
          )
        }))
      );
    } catch (error) {
      console.error('Error selecting prompt:', error);
      setError('Failed to load selected module.');
    }
  };

  const createFileThumbnail = (file: File): string | undefined => {
    if (file.type.startsWith('image/')) {
      return URL.createObjectURL(file);
    }
    return undefined;
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const files = event.target.files;
    if (!files) return;

    const allowedTypes = ['image/*', 'application/pdf', 'text/*', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    const maxSize = 10 * 1024 * 1024;

    const validFiles: ChatFile[] = [];
    const errors: string[] = [];

    Array.from(files).forEach((file) => {
      if (!openaiService.validateFileType(file, allowedTypes)) {
        errors.push(`${file.name}: Unsupported file type`);
        return;
      }

      if (file.size > maxSize) {
        errors.push(`${file.name}: File too large (max 10MB)`);
        return;
      }

      validFiles.push({
        file,
        id: `${Date.now()}-${Math.random()}`,
        thumbnail: createFileThumbnail(file)
      });
    });

    if (errors.length > 0) {
      setError(errors.join(', '));
      setTimeout(() => setError(null), 5000);
    }

    setAttachedFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (id: string): void => {
    setAttachedFiles(prev => {
      const fileToRemove = prev.find(f => f.id === id);
      if (fileToRemove?.thumbnail) {
        URL.revokeObjectURL(fileToRemove.thumbnail);
      }
      return prev.filter(f => f.id !== id);
    });
  };

  const handleSendMessage = async (): Promise<void> => {
    if (!inputValue.trim() && attachedFiles.length === 0) return;
    if (!selectedPrompt) {
      setError('Please select a module from the sidebar');
      return;
    }

    const messageId = `${Date.now()}`;
    const userMessage: Message = {
      id: messageId,
      type: 'user',
      content: inputValue,
      files: attachedFiles,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);

    const currentInput = inputValue;
    const currentFiles = [...attachedFiles];

    setInputValue('');
    setAttachedFiles([]);
    setIsGenerating(true);
    setError(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    const aiMessageId = `ai-${Date.now()}`;
    const aiMessage: Message = {
      id: aiMessageId,
      type: 'ai',
      content: '',
      timestamp: new Date(),
      isStreaming: true
    };

    setMessages(prev => [...prev, aiMessage]);

    try {
      const files = currentFiles.map(chatFile => chatFile.file);

      abortControllerRef.current = new AbortController();

      let accumulatedContent = '';

      const conversationHistory = ConversationHistoryManager.formatConversationForAPI(messages);

      await openaiService.generateStreamingReport(
        {
          promptId: selectedPrompt.id,
          userPrompt: currentInput,
          type: type,
          conversationHistory: conversationHistory
        },
        currentFiles.map(chatFile => chatFile.file),
        (chunk: string) => {
          accumulatedContent += chunk;

          setMessages(prev => prev.map(msg =>
            msg.id === aiMessageId
              ? { ...msg, content: accumulatedContent }
              : msg
          ));
        },
        abortControllerRef.current.signal
      );

      // Check if prompt title contains "copilot" - if so, skip code extraction
      console.log('selectedPrompt', selectedPrompt.title);
      const shouldExtractCodes = !selectedPrompt.title.toLowerCase().includes('copilot');

      if (shouldExtractCodes) {
        // Mark as extracting codes and extract them
        setMessages(prev => prev.map(msg =>
          msg.id === aiMessageId
            ? { ...msg, isStreaming: false, isExtractingCodes: true }
            : msg
        ));

        try {
          const extractedCodes = await openaiService.extractMedicalCodes(accumulatedContent);
          setMessages(prev => prev.map(msg =>
            msg.id === aiMessageId
              ? { ...msg, isExtractingCodes: false, extractedCodes }
              : msg
          ));
        } catch (codeError) {
          console.error('Error extracting medical codes:', codeError);
          setMessages(prev => prev.map(msg =>
            msg.id === aiMessageId
              ? { ...msg, isExtractingCodes: false }
              : msg
          ));
        }
      } else {
        // Just mark as finished without extracting codes
        setMessages(prev => prev.map(msg =>
          msg.id === aiMessageId
            ? { ...msg, isStreaming: false }
            : msg
        ));
      }

    } catch (error: any) {
      console.error('Error generating report:', error);

      let errorMessage = 'Sorry, there was an error generating the response.';

      if (error.name === 'AbortError') {
        errorMessage = 'Request was cancelled.';
      } else if (error.message?.includes('429')) {
        errorMessage = 'Rate limit exceeded. Please try again in a moment.';
      } else if (error.message?.includes('413')) {
        errorMessage = 'Files too large. Please reduce file sizes and try again.';
      } else if (error.message?.includes('network')) {
        errorMessage = 'Network error. Please check your connection and try again.';
      }

      setMessages(prev => prev.map(msg =>
        msg.id === aiMessageId
          ? { ...msg, content: errorMessage, isStreaming: false }
          : msg
      ));

      if (error.name !== 'AbortError') {
        try {
          // Prepare conversation history for retry
          const retryConversationHistory = ConversationHistoryManager.formatConversationForAPI(messages);
          
          const retryResponse = await openaiService.generateReportWithRetry(
            {
              promptId: selectedPrompt.id,
              userPrompt: currentInput,
              type: type,
              conversationHistory: retryConversationHistory
            },
            currentFiles.map(chatFile => chatFile.file),
          );

          // For retry, codes are extracted by backend, but check if we should use them
          const shouldUseExtractedCodes = !selectedPrompt.title.toLowerCase().includes('copilot');
          const extractedCodes = shouldUseExtractedCodes ? retryResponse.extractedCodes : undefined;
          setMessages(prev => prev.map(msg =>
            msg.id === aiMessageId
              ? { 
                  ...msg, 
                  content: retryResponse.report, 
                  isStreaming: false, 
                  isExtractingCodes: false,
                  extractedCodes 
                }
              : msg
          ));
        } catch (retryError) {
          console.error('Retry failed:', retryError);
        }
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
      
      // Save conversation after generating response
      if (selectedPrompt) {
        // Use a timeout to ensure all state updates are complete
        setTimeout(() => {
          setMessages(currentMessages => {
            ConversationHistoryManager.saveConversation(selectedPrompt.id, currentMessages);
            return currentMessages;
          });
        }, 100);
      }
    }
  };

  const stopGeneration = (): void => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
    }
  };

  const copyMessage = async (content: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(content);
    } catch (error) {
      console.error('Failed to copy message:', error);
      setError('Failed to copy message to clipboard');
    }
  };

  const downloadMessage = (content: string, filename: string = 'ai-response.txt'): void => {
    try {
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download message:', error);
      setError('Failed to download message');
    }
  };

  const clearChatHistory = (): void => {
    setMessages([]);
    setAttachedFiles([]);
    setInputValue('');
    
    // Clean up any existing thumbnails
    attachedFiles.forEach(file => {
      if (file.thumbnail) {
        URL.revokeObjectURL(file.thumbnail);
      }
    });
    
    // Clear file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    
    // Stop any ongoing generation
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
    }
    
    // Clear conversation from localStorage
    if (selectedPrompt) {
      ConversationHistoryManager.clearConversation(selectedPrompt.id);
    }
  };

  useEffect(() => {
    return () => {
      // Save current conversation before unmounting
      if (selectedPrompt && messages.length > 0) {
        ConversationHistoryManager.saveConversation(selectedPrompt.id, messages);
      }
      
      // Clean up thumbnails
      attachedFiles.forEach(file => {
        if (file.thumbnail) {
          URL.revokeObjectURL(file.thumbnail);
        }
      });
    };
  }, [selectedPrompt, messages, attachedFiles]);

  // Auto-save conversation periodically when messages change
  useEffect(() => {
    if (selectedPrompt && messages.length > 0) {
      const timeoutId = setTimeout(() => {
        ConversationHistoryManager.saveConversation(selectedPrompt.id, messages);
      }, 1000); // Save after 1 second of inactivity

      return () => clearTimeout(timeoutId);
    }
  }, [selectedPrompt, messages]);

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {error && (
        <div className="fixed top-4 right-4 z-50 bg-red-50 border border-red-200 rounded-xl p-4 shadow-lg flex items-start space-x-3 max-w-md">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-800">Error</p>
            <p className="text-sm text-red-600">{error}</p>
          </div>
          <button
            onClick={() => setError(null)}
            className="text-red-400 hover:text-red-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mobile menu button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-white rounded-xl p-3 shadow-lg border border-slate-200 hover:bg-slate-50 transition-colors"
      >
        <Menu className="w-5 h-5 text-slate-600" />
      </button>

      <CategorySidebar
        sidebarOpen={sidebarOpen}
        promptCategories={promptCategories}
        selectedCategory={selectedCategory}
        isLoading={isLoading}
        onCategorySelect={handleCategorySelect}
        categoryVisibility={categoryVisibility}
        toggleCategoryVisibility={toggleCategoryVisibility}
      />

      {!showChat ? (
        <ModuleGrid
          selectedCategory={selectedCategory}
          promptCategories={promptCategories}
          selectedPrompt={selectedPrompt}
          onModuleSelect={handleModuleSelect}
          categoryVisibility={categoryVisibility}
          toggleCategoryVisibility={toggleCategoryVisibility}
        />
      ) : (
        <div className="flex-1 flex flex-col">
          <ChatHeader
            selectedPrompt={selectedPrompt}
            onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
            aiServiceType={type}
            onAIServiceChange={setType}
            onClearChat={clearChatHistory}
            onBackToModules={() => setShowChat(false)}
            promptCategories={promptCategories}
            selectedCategory={selectedCategory}
            categoryVisibility={categoryVisibility}
            toggleCategoryVisibility={toggleCategoryVisibility}
          />

          <ChatMessages
            messages={messages}
            selectedPrompt={selectedPrompt}
            onCopyMessage={copyMessage}
            onDownloadMessage={downloadMessage}
          />

          <ChatInput
            inputValue={inputValue}
            setInputValue={setInputValue}
            attachedFiles={attachedFiles}
            setAttachedFiles={setAttachedFiles}
            selectedPrompt={selectedPrompt}
            isGenerating={isGenerating}
            onSendMessage={handleSendMessage}
            onStopGeneration={stopGeneration}
            onFileUpload={handleFileUpload}
            onRemoveFile={removeFile}
            setError={setError}
          />
        </div>
      )}
    </div>
  );
};

export default AIAssistantPlatform;