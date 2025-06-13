"use client"

import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Paperclip, 
  X, 
  FileText, 
  Image, 
  File, 
  Mic, 
  Square, 
  Menu,
  ChevronRight,
  Sparkles,
  MessageSquare,
  Clock,
  Settings,
  User,
  LogOut,
  Download,
  Copy,
  AlertCircle
} from 'lucide-react';
import { openaiService, Prompt, PromptTreeNode } from '../../lib/api/services/openai.service';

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
}

const AIAssistantPlatform: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState<string>('');
  const [attachedFiles, setAttachedFiles] = useState<ChatFile[]>([]);
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [promptCategories, setPromptCategories] = useState<PromptTreeNode[]>([]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = (): void => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    fetchPromptCategories();
  }, []);

  const fetchPromptCategories = async (): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);
      
      const promptTree = await openaiService.getPromptsTree();
      setPromptCategories(promptTree);
      
      // Auto-select first prompt if available
      if (promptTree.length > 0 && promptTree[0].prompts.length > 0) {
        const firstPromptData = await openaiService.getPromptById(promptTree[0].prompts[0].id);
        setSelectedPrompt(firstPromptData);
      }
    } catch (error) {
      console.error('Error fetching prompt categories:', error);
      setError('Failed to load modules. Please try refreshing the page.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePromptSelection = async (promptId: string): Promise<void> => {
    try {
      setError(null);
      const promptData = await openaiService.getPromptById(promptId);
      setSelectedPrompt(promptData);
      
      // Increment usage count
      await openaiService.incrementPromptUsage(promptId);
      
      // Update the prompt tree to reflect new usage count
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

  const getFileIcon = (file: File): JSX.Element => {
    return React.createElement(openaiService.getFileIcon(file) === '🖼️' ? Image : 
                              openaiService.getFileIcon(file) === '📄' ? FileText : File, 
                              { className: "w-4 h-4" });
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
    const maxSize = 10 * 1024 * 1024; // 10MB

    const validFiles: ChatFile[] = [];
    const errors: string[] = [];

    Array.from(files).forEach((file) => {
      // Validate file type
      if (!openaiService.validateFileType(file, allowedTypes)) {
        errors.push(`${file.name}: Unsupported file type`);
        return;
      }

      // Validate file size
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

    // Validate prompt before proceeding
    const isValidPrompt = await openaiService.validatePrompt(selectedPrompt.id);
    if (!isValidPrompt) {
      setError('Selected module is no longer available. Please choose another one.');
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

    // Clear file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // Create AI message placeholder for streaming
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
      
      await openaiService.generateStreamingReport(
        {
          promptId: selectedPrompt.id,
          userPrompt: currentInput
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

      setMessages(prev => prev.map(msg => 
        msg.id === aiMessageId 
          ? { ...msg, isStreaming: false }
          : msg
      ));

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
          const retryResponse = await openaiService.generateReportWithRetry(
            {
              promptId: selectedPrompt.id,
              userPrompt: currentInput
            },
            currentFiles.map(chatFile => chatFile.file),
          );

          setMessages(prev => prev.map(msg => 
            msg.id === aiMessageId 
              ? { ...msg, content: retryResponse.report, isStreaming: false }
              : msg
          ));
        } catch (retryError) {
          console.error('Retry failed:', retryError);
        }
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const stopGeneration = (): void => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>): void => {
    setInputValue(e.target.value);
    
    // Auto-resize textarea
    const target = e.target;
    target.style.height = 'auto';
    target.style.height = Math.min(target.scrollHeight, 128) + 'px';
  };

  const toggleRecording = (): void => {
    setIsRecording(!isRecording);
    // TODO: Implement voice recording functionality
  };

  const handleFileButtonClick = (): void => {
    fileInputRef.current?.click();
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

  // Cleanup thumbnails on unmount
  useEffect(() => {
    return () => {
      attachedFiles.forEach(file => {
        if (file.thumbnail) {
          URL.revokeObjectURL(file.thumbnail);
        }
      });
    };
  }, []);

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Error Toast */}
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

      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-white shadow-xl border-r border-slate-200 flex flex-col overflow-hidden`}>
        <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-blue-600 to-purple-600">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">AI Assistant</h1>
              <p className="text-blue-100 text-sm">Choose your module</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            promptCategories.map((category, categoryIndex) => (
              <div key={categoryIndex} className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wider px-2">
                  {category.category}
                </h3>
                <div className="space-y-1">
                  {category.prompts.map((prompt) => (
                    <button
                      key={prompt.id}
                      onClick={() => handlePromptSelection(prompt.id)}
                      className={`w-full text-left p-3 rounded-xl transition-all duration-200 group ${
                        selectedPrompt?.id === prompt.id
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <h4 className={`font-medium text-sm mb-1 truncate ${
                            selectedPrompt?.id === prompt.id ? 'text-white' : 'text-slate-900'
                          }`}>
                            {prompt.title}
                          </h4>
                          {prompt.description && (
                            <p className={`text-xs line-clamp-2 ${
                              selectedPrompt?.id === prompt.id ? 'text-blue-100' : 'text-slate-500'
                            }`}>
                              {prompt.description}
                            </p>
                          )}
                          <div className="flex items-center mt-2 space-x-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              selectedPrompt?.id === prompt.id 
                                ? 'bg-white/20 text-white' 
                                : 'bg-slate-200 text-slate-600'
                            }`}>
                              v{prompt.version}
                            </span>
                            <span className={`text-xs ${
                              selectedPrompt?.id === prompt.id ? 'text-blue-100' : 'text-slate-400'
                            }`}>
                              {prompt.usageCount} uses
                            </span>
                          </div>
                        </div>
                        <ChevronRight className={`w-4 h-4 transition-transform ${
                          selectedPrompt?.id === prompt.id ? 'text-white rotate-90' : 'text-slate-400 group-hover:translate-x-1'
                        }`} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-900">John Doe</p>
              <p className="text-xs text-slate-500">Premium Plan</p>
            </div>
            <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-xl flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="font-semibold text-slate-900">
                    {selectedPrompt ? selectedPrompt.title : 'Select a Module'}
                  </h1>
                  <p className="text-sm text-slate-500">
                    {selectedPrompt ? 'AI-powered assistant ready' : 'Choose from the sidebar to begin'}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
                <Clock className="w-5 h-5" />
              </button>
              <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-gradient-to-r from-blue-100 to-purple-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <Sparkles className="w-10 h-10 text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-3">
                {selectedPrompt ? `Ready to use ${selectedPrompt.title}` : 'Welcome to AI Assistant'}
              </h2>
              <p className="text-slate-500 max-w-md mx-auto">
                {selectedPrompt 
                  ? selectedPrompt.description || 'Send a message or upload files to get started'
                  : 'Select a module from the sidebar to begin your AI-powered workflow'
                }
              </p>
            </div>
          )}

          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex items-start space-x-4 max-w-4xl ${message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                  message.type === 'user' 
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500' 
                    : 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                }`}>
                  <span className="text-white font-semibold text-sm">
                    {message.type === 'user' ? 'U' : 'AI'}
                  </span>
                </div>
                
                <div className={`group relative ${
                  message.type === 'user' 
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white' 
                    : 'bg-white border border-slate-200 text-slate-900'
                } rounded-2xl px-6 py-4 shadow-sm`}>
                  
                  {/* Message Actions */}
                  {message.type === 'ai' && message.content && !message.isStreaming && (
                    <div className="absolute -top-2 -right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => copyMessage(message.content)}
                        className="p-2 bg-white border border-slate-200 rounded-lg shadow-sm hover:bg-slate-50 transition-colors"
                        title="Copy message"
                      >
                        <Copy className="w-3 h-3 text-slate-600" />
                      </button>
                      <button
                        onClick={() => downloadMessage(message.content)}
                        className="p-2 bg-white border border-slate-200 rounded-lg shadow-sm hover:bg-slate-50 transition-colors"
                        title="Download message"
                      >
                        <Download className="w-3 h-3 text-slate-600" />
                      </button>
                    </div>
                  )}

                  {message.files && message.files.length > 0 && (
                    <div className="mb-4 space-y-3">
                      {message.files.map((chatFile) => (
                        <div key={chatFile.id} className={`flex items-center space-x-3 p-3 rounded-xl ${
                          message.type === 'user' ? 'bg-white/10 backdrop-blur-sm' : 'bg-slate-50'
                        }`}>
                          {chatFile.thumbnail ? (
                            <img 
                              src={chatFile.thumbnail} 
                              alt={chatFile.file.name}
                              className="w-12 h-12 object-cover rounded-lg"
                            />
                          ) : (
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                              message.type === 'user' ? 'bg-white/20' : 'bg-slate-200'
                            }`}>
                              {getFileIcon(chatFile.file)}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium truncate ${
                              message.type === 'user' ? 'text-white' : 'text-slate-900'
                            }`}>
                              {chatFile.file.name}
                            </p>
                            <p className={`text-xs ${
                              message.type === 'user' ? 'text-blue-100' : 'text-slate-500'
                            }`}>
                              {openaiService.formatFileSize(chatFile.file.size)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {message.content && (
                    <div className="whitespace-pre-wrap leading-relaxed">
                      {message.content}
                      {message.isStreaming && (
                        <span className="inline-block w-2 h-5 bg-current ml-1 animate-pulse" />
                      )}
                    </div>
                  )}
                  
                  <p className={`text-xs mt-3 ${
                    message.type === 'user' ? 'text-blue-100' : 'text-slate-400'
                  }`}>
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            </div>
          ))}
          
          <div ref={messagesEndRef} />
        </div>

        {/* File Attachments Preview */}
        {attachedFiles.length > 0 && (
          <div className="border-t border-slate-200 bg-white p-4">
            <div className="flex flex-wrap gap-3">
              {attachedFiles.map((chatFile) => (
                <div key={chatFile.id} className="relative group">
                  <div className="flex items-center space-x-3 bg-slate-50 rounded-xl p-3 pr-10 border border-slate-200">
                    {chatFile.thumbnail ? (
                      <img 
                        src={chatFile.thumbnail} 
                        alt={chatFile.file.name}
                        className="w-10 h-10 object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-slate-200 rounded-lg flex items-center justify-center">
                        {getFileIcon(chatFile.file)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate max-w-36">
                        {chatFile.file.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {openaiService.formatFileSize(chatFile.file.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFile(chatFile.id)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-red-600"
                    type="button"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="border-t border-slate-200 bg-white p-6">
          <div className="flex items-end space-x-4">
            <div className="flex-1">
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder={selectedPrompt ? `Ask ${selectedPrompt.title}...` : "Select a module to get started..."}
                  disabled={!selectedPrompt || isGenerating}
                  className="w-full resize-none rounded-2xl border border-slate-300 px-6 py-4 pr-20 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent max-h-32 disabled:bg-slate-50 disabled:text-slate-400 transition-colors"
                  rows={1}
                  style={{
                    minHeight: '56px',
                    height: 'auto',
                  }}
                />
                
                <div className="absolute right-3 bottom-3 flex items-center space-x-2">
                  <button
                    onClick={handleFileButtonClick}
                    disabled={!selectedPrompt || isGenerating}
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    type="button"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>
                  
                  <button
                    onClick={toggleRecording}
                    disabled={!selectedPrompt || isGenerating}
                    className={`p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      isRecording 
                        ? 'text-red-500 bg-red-50 hover:bg-red-100' 
                        : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                    }`}
                    type="button"
                  >
                    {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </div>
            
            {isGenerating ? (
              <button
                onClick={stopGeneration}
                className="bg-red-500 text-white px-6 py-4 rounded-2xl hover:bg-red-600 transition-colors flex items-center space-x-2 shadow-lg"
                type="button"
              >
                <Square className="w-5 h-5" />
                <span className="font-medium">Stop</span>
              </button>
            ) : (
              <button
                onClick={handleSendMessage}
                disabled={(!inputValue.trim() && attachedFiles.length === 0) || !selectedPrompt}
                className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-4 rounded-2xl hover:from-blue-600 hover:to-purple-600 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed transition-all duration-200 flex items-center space-x-2 shadow-lg disabled:shadow-none"
                type="button"
              >
                <Send className="w-5 h-5" />
                <span className="font-medium">Send</span>
              </button>
            )}
          </div>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileUpload}
          className="hidden"
          accept="image/*,.pdf,.doc,.docx,.txt,.csv,.json,.xlsx,.xls"
        />
      </div>
    </div>
  );
};

export default AIAssistantPlatform;