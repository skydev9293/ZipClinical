import React, { useRef, useEffect, useState } from 'react';
import {
  Sparkles,
  FileText,
  Image,
  File,
  Copy,
  Download,
  Brain,
  FileCheck
} from 'lucide-react';
import { openaiService, Prompt, ExtractedCodes } from '../lib/api/services/openai.service';
import { MarkdownRenderer } from './MarkDown';
import MedicalCodesDisplay from './MedicalCodesDisplay';
import CodeExtractionLoader from './CodeExtractionLoader';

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

interface ChatMessagesProps {
  messages: Message[];
  selectedPrompt: Prompt | null;
  onCopyMessage: (content: string) => Promise<void>;
  onDownloadMessage: (content: string, filename?: string) => void;
  onCopyNote?: (content: string) => Promise<void>; // New prop for copy note functionality
}

const ThinkingAnimation = () => {
  return (
    <div className="flex items-center space-x-2 py-4">
      <Brain className="w-5 h-5 text-emerald-500" />
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
      </div>
      <span className="text-sm text-emerald-600 font-medium">AI is thinking...</span>
    </div>
  );
};

const ChatMessages: React.FC<ChatMessagesProps> = ({
  messages,
  selectedPrompt,
  onCopyMessage,
  onDownloadMessage,
  onCopyNote
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [copiedMessageIds, setCopiedMessageIds] = useState<Set<string>>(new Set());

  // Global click handler to reset copied state
  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
      // Check if the click is on a "Copy Entire SOAP Note" button
      const target = event.target as HTMLElement;
      const isClickOnCopyButton = target.closest('button')?.querySelector('span')?.textContent?.includes('Copy Entire SOAP Note') || 
                                  target.closest('button')?.querySelector('span')?.textContent?.includes('Note Copied');
      
      // If not clicking on the copy button, reset all copied states
      if (!isClickOnCopyButton) {
        setCopiedMessageIds(new Set());
      }
    };

    // Add event listener to document
    document.addEventListener('click', handleGlobalClick);

    // Cleanup
    return () => {
      document.removeEventListener('click', handleGlobalClick);
    };
  }, []);

  const handleCopyNote = async (messageId: string, content: string) => {
    try {
      if (onCopyNote) {
        await onCopyNote(content);
      } else {
        await onCopyMessage(content);
      }
      
      // Add this message ID to copied set
      setCopiedMessageIds(prev => new Set(prev).add(messageId));
    } catch (error) {
      console.error('Failed to copy note:', error);
    }
  };

  const scrollToBottom = (): void => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getFileIcon = (file: File): JSX.Element => {
    return React.createElement(openaiService.getFileIcon(file) === '🖼️' ? Image :
      openaiService.getFileIcon(file) === '📄' ? FileText : File,
      { className: "w-4 h-4" });
  };

  return (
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
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${message.type === 'user'
              ? 'bg-gradient-to-r from-blue-500 to-purple-500'
              : 'bg-gradient-to-r from-emerald-400 to-cyan-400'
              }`}>
              <span className="text-white font-semibold text-sm">
                {message.type === 'user' ? 'U' : 'AI'}
              </span>
            </div>

            <div className={`group relative ${message.type === 'user'
              ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
              : 'bg-white border border-slate-200 text-slate-900'
              } rounded-2xl px-6 py-4 shadow-sm`}>

              {message.type === 'ai' && message.content && !message.isStreaming && (
                <div className="absolute -top-3 -right-3 flex space-x-1">
                  <button
                    onClick={() => onCopyMessage(message.content)}
                    className="p-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
                    title="Copy message"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => onDownloadMessage(message.content)}
                    className="p-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
                    title="Download message"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                </div>
              )}

              {message.files && message.files.length > 0 && (
                <div className="mb-4 space-y-3">
                  {message.files.map((chatFile) => (
                    <div key={chatFile.id} className={`flex items-center space-x-3 p-3 rounded-xl ${message.type === 'user' ? 'bg-white/10 backdrop-blur-sm' : 'bg-slate-50'
                      }`}>
                      {chatFile.thumbnail ? (
                        <img
                          src={chatFile.thumbnail}
                          alt={chatFile.file.name}
                          className="w-12 h-12 object-cover rounded-lg"
                        />
                      ) : (
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${message.type === 'user' ? 'bg-white/20' : 'bg-slate-200'
                          }`}>
                          {getFileIcon(chatFile.file)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${message.type === 'user' ? 'text-white' : 'text-slate-900'
                          }`}>
                          {chatFile.file.name}
                        </p>
                        <p className={`text-xs ${message.type === 'user' ? 'text-blue-100' : 'text-slate-500'
                          }`}>
                          {openaiService.formatFileSize(chatFile.file.size)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {message.isStreaming && !message.content && (
                <ThinkingAnimation />
              )}

              {message.content && (
                <div className="leading-relaxed">
                  {message.type === 'ai' ? (
                    <>
                      <MarkdownRenderer content={message.content} />
                      {/* Copy Note Button - positioned above codes section */}
                      {!message.isStreaming && (
                        <div className="flex justify-end mt-4 mb-4">
                          <button
                            onClick={() => handleCopyNote(message.id, message.content)}
                            className={`flex items-center space-x-2 px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 transform hover:scale-105 text-sm font-medium ${
                              copiedMessageIds.has(message.id)
                                ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                            title={copiedMessageIds.has(message.id) ? "Note copied!" : "Copy entire SOAP note"}
                          >
                            <FileCheck className="w-4 h-4" />
                            <span>
                              {copiedMessageIds.has(message.id) ? 'Note Copied' : 'Copy Entire SOAP Note'}
                            </span>
                          </button>
                        </div>
                      )}
                      {!message.isStreaming && !message.isExtractingCodes && message.extractedCodes && (
                        <MedicalCodesDisplay extractedCodes={message.extractedCodes} />
                      )}
                      {!message.isStreaming && message.isExtractingCodes && (
                        <CodeExtractionLoader />
                      )}
                    </>
                  ) : (
                    <div className="whitespace-pre-wrap">
                      {message.content}
                    </div>
                  )}
                  {message.isStreaming && (
                    <span className="inline-block w-2 h-5 bg-current ml-1 animate-pulse" />
                  )}
                </div>
              )}



              <p className={`text-xs mt-3 ${message.type === 'user' ? 'text-blue-100' : 'text-slate-400'
                }`}>
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        </div>
      ))}

      <div ref={messagesEndRef} />
    </div>
  );
};

export default ChatMessages;