import React, { useRef, useState, useEffect } from 'react';
import {
  Send,
  Paperclip,
  X,
  FileText,
  Image,
  File,
  Square,
  Mic,
  MicOff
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
  const [isRecording, setIsRecording] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [interimTranscript, setInterimTranscript] = useState('');

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognitionInstance = new SpeechRecognition();
        recognitionInstance.continuous = true;
        recognitionInstance.interimResults = true;
        recognitionInstance.lang = 'en-US';

        recognitionInstance.onstart = () => {
          setIsRecording(true);
          setInterimTranscript('');
        };

        recognitionInstance.onresult = (event: any) => {
          let finalTranscript = '';
          let interim = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interim += transcript;
            }
          }

          if (finalTranscript) {
            setInputValue(inputValue + finalTranscript + ' ');
            setInterimTranscript('');
          } else {
            setInterimTranscript(interim);
          }
        };

        recognitionInstance.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          setIsRecording(false);
          setInterimTranscript('');
          
          let errorMessage = 'Voice input error occurred.';
          switch (event.error) {
            case 'no-speech':
              errorMessage = 'No speech detected. Please try again.';
              break;
            case 'audio-capture':
              errorMessage = 'Microphone not accessible. Please check permissions.';
              break;
            case 'not-allowed':
              errorMessage = 'Microphone access denied. Please enable microphone permissions.';
              break;
            case 'network':
              errorMessage = 'Network error occurred during voice input.';
              break;
          }
          setError(errorMessage);
        };

        recognitionInstance.onend = () => {
          setIsRecording(false);
          setInterimTranscript('');
        };

        setRecognition(recognitionInstance);
      }
    }
  }, [setInputValue, setError]);

  const toggleVoiceInput = () => {
    if (!recognition) {
      setError('Voice input is not supported in this browser. Please use Chrome, Safari, or Edge.');
      return;
    }

    if (isRecording) {
      recognition.stop();
    } else {
      try {
        recognition.start();
      } catch (error) {
        console.error('Failed to start voice recognition:', error);
        setError('Failed to start voice input. Please try again.');
      }
    }
  };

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
      {/* Recording Status Banner */}
      {isRecording && (
        <div className="border-t border-slate-200 bg-gradient-to-r from-blue-50 to-purple-50 p-3">
          <div className="flex items-center justify-center space-x-3">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-gray-700">Listening...</span>
            </div>
            {interimTranscript && (
              <div className="text-sm text-gray-500 italic max-w-md truncate">
                "{interimTranscript}"
              </div>
            )}
          </div>
        </div>
      )}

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
                value={inputValue + (interimTranscript ? ` ${interimTranscript}` : '')}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={selectedPrompt ? `Ask ${selectedPrompt.title}...` : "Select a module to get started..."}
                disabled={!selectedPrompt || isGenerating}
                className={`w-full resize-none rounded-2xl border px-6 py-4 pr-28 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent max-h-32 disabled:bg-slate-50 disabled:text-slate-400 transition-all duration-200 ${
                  isRecording 
                    ? 'border-blue-300 bg-blue-50 shadow-lg ring-2 ring-blue-200' 
                    : 'border-slate-300'
                }`}
                rows={1}
                style={{
                  minHeight: '56px',
                  height: 'auto',
                  color: '#1d1c1f'
                }}
              />

              <div className="absolute right-3 bottom-3 flex items-center space-x-2">
                <div className="relative">
                  {/* Pulsing rings when recording */}
                  {isRecording && (
                    <>
                      <div className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-75 scale-150"></div>
                      <div className="absolute inset-0 rounded-full bg-red-300 animate-ping opacity-50 scale-125 animation-delay-200"></div>
                    </>
                  )}
                  
                  <button
                    onClick={toggleVoiceInput}
                    disabled={!selectedPrompt || isGenerating}
                    className={`relative p-2 rounded-full transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                      isRecording 
                        ? 'text-white bg-red-500 shadow-lg scale-110' 
                        : 'text-slate-500 hover:text-blue-600 hover:bg-blue-50'
                    }`}
                    type="button"
                    title={isRecording ? 'Stop voice input' : 'Start voice input'}
                  >
                    {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                </div>
                
                <button
                  onClick={handleFileButtonClick}
                  disabled={!selectedPrompt || isGenerating}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  type="button"
                  title="Attach file"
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

      <style jsx>{`
        .animation-delay-200 {
          animation-delay: 200ms;
        }
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </>
  );
};

export default ChatInput;