import React, { useRef } from 'react';
import {
  Send,
  Paperclip,
  X,
  FileText,
  Image,
  File,
  Square
} from 'lucide-react';
import { openaiService, Prompt } from '../lib/api/services/openai.service';

interface ChatFile {
  file: File;
  id: string;
  thumbnail?: string;
}

interface ChatInputProps {
  inputValue: string;
  setInputValue: (value: string) => void;
  attachedFiles: ChatFile[];
  setAttachedFiles: React.Dispatch<React.SetStateAction<ChatFile[]>>;
  selectedPrompt: Prompt | null;
  isGenerating: boolean;
  onSendMessage: () => Promise<void>;
  onStopGeneration: () => void;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (id: string) => void;
  setError: (error: string | null) => void;
}

const ChatInput: React.FC<ChatInputProps> = ({
  inputValue,
  setInputValue,
  attachedFiles,
  selectedPrompt,
  isGenerating,
  onSendMessage,
  onStopGeneration,
  onFileUpload,
  onRemoveFile,
  setError
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const getFileIcon = (file: File): JSX.Element => {
    return React.createElement(openaiService.getFileIcon(file) === '🖼️' ? Image :
      openaiService.getFileIcon(file) === '📄' ? FileText : File,
      { className: "w-4 h-4" });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>): void => {
    setInputValue(e.target.value);

    // Auto-resize textarea
    const target = e.target;
    target.style.height = 'auto';
    target.style.height = Math.min(target.scrollHeight, 128) + 'px';
  };

  const handleFileButtonClick = (): void => {
    fileInputRef.current?.click();
  };

  return (
    <>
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
                  onClick={() => onRemoveFile(chatFile.id)}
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
                  color: '#1d1c1f'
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
              </div>
            </div>
          </div>

          {isGenerating ? (
            <button
              onClick={onStopGeneration}
              className="bg-red-500 text-white px-6 py-4 rounded-2xl hover:bg-red-600 transition-colors flex items-center space-x-2 shadow-lg"
              type="button"
            >
              <Square className="w-5 h-5" />
              <span className="font-medium">Stop</span>
            </button>
          ) : (
            <button
              onClick={onSendMessage}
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
        onChange={onFileUpload}
        className="hidden"
        accept="image/*,.pdf,.doc,.docx,.txt,.csv,.json,.xlsx,.xls"
      />
    </>
  );
};

export default ChatInput;