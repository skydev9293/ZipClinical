import React, { useRef, useState } from 'react';
import {
  Paperclip,
  X,
  Loader2,
  AlertCircle,
  Eye
} from 'lucide-react';

interface CompactFileUploadProps {
  currentFiles: string[];
  onFilesChange: (fileUrls: string[]) => void;
  uploadFunction: (files: File[]) => Promise<{ fileUrls: string[] }>;
  deleteFunction: (fileUrl: string) => Promise<void>;
  onNotification: (notification: {
    type: 'success' | 'error' | 'warning';
    title: string;
    message: string;
  }) => void;
  maxFiles?: number;
  maxSize?: number;
  disabled?: boolean;
  acceptedTypes?: string;
}

const CompactFileUpload: React.FC<CompactFileUploadProps> = ({
  currentFiles = [],
  onFilesChange,
  uploadFunction,
  deleteFunction,
  onNotification,
  maxFiles = 1,
  maxSize = 10 * 1024 * 1024, // 10MB default
  disabled = false,
  acceptedTypes = "image/*,application/pdf,.doc,.docx,.txt"
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = () => {
    if (disabled || isUploading) return;
    
    // Add a small delay to prevent conflicts with other file choosers
    setTimeout(() => {
      try {
        fileInputRef.current?.click();
      } catch (error) {
        console.error('Error opening file chooser:', error);
        onNotification({
          type: 'error',
          title: 'File Chooser Error',
          message: 'Unable to open file chooser. Please try again.'
        });
      }
    }, 100);
  };

  const handleFileView = (fileUrl: string) => {
    // Prevent window.open when file operations are active
    if (isUploading) {
      onNotification({
        type: 'warning',
        title: 'File Upload in Progress',
        message: 'Please wait for the current upload to complete before viewing files.'
      });
      return;
    }
    
    try {
      window.open(fileUrl, '_blank');
    } catch (error) {
      console.error('Error opening file:', error);
      onNotification({
        type: 'error',
        title: 'Cannot Open File',
        message: 'Unable to open the file. Please try again.'
      });
      // Fallback: try to navigate to the file directly
      try {
        window.location.href = fileUrl;
      } catch (fallbackError) {
        console.error('Fallback navigation failed:', fallbackError);
      }
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    // Validate file count
    if (maxFiles && (currentFiles.length + files.length) > maxFiles) {
      onNotification({
        type: 'error',
        title: 'Too Many Files',
        message: `Maximum ${maxFiles} file(s) allowed`
      });
      return;
    }

    // Validate file sizes
    const oversizedFiles = files.filter(file => file.size > maxSize);
    if (oversizedFiles.length > 0) {
      onNotification({
        type: 'error',
        title: 'File Too Large',
        message: `File size must be less than ${formatFileSize(maxSize)}`
      });
      return;
    }

    setIsUploading(true);
    try {
      const response = await uploadFunction(files);
      const newFileUrls = [...currentFiles, ...response.fileUrls];
      onFilesChange(newFileUrls);

      onNotification({
        type: 'success',
        title: 'Upload Successful',
        message: `${files.length} file(s) uploaded successfully`
      });
    } catch (error) {
      console.error('Error uploading files:', error);
      onNotification({
        type: 'error',
        title: 'Upload Failed',
        message: 'Failed to upload file. Please try again.'
      });
    } finally {
      setIsUploading(false);
      // Reset input
      if (fileInputRef.current) {
        try {
          fileInputRef.current.value = '';
        } catch (error) {
          console.error('Error resetting file input:', error);
        }
      }
    }
  };

  const handleRemoveFile = async (fileUrl: string, index: number) => {
    if (isUploading) {
      onNotification({
        type: 'warning',
        title: 'Upload in Progress',
        message: 'Please wait for the current upload to complete before removing files.'
      });
      return;
    }

    try {
      if (deleteFunction) {
        await deleteFunction(fileUrl);
      }
      
      const newFileUrls = currentFiles.filter((_, i) => i !== index);
      onFilesChange(newFileUrls);

      onNotification({
        type: 'success',
        title: 'File Removed',
        message: 'File has been removed successfully.'
      });
    } catch (error) {
      console.error('Error removing file:', error);
      onNotification({
        type: 'error',
        title: 'Remove Failed',
        message: 'Failed to remove file. Please try again.'
      });
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getFileName = (fileUrl: string): string => {
    return fileUrl.split('/').pop() || 'Unknown file';
  };

  return (
    <div className="flex items-center space-x-2">
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileChange}
        accept={acceptedTypes}
        multiple={maxFiles > 1}
        className="hidden"
        disabled={disabled || isUploading}
      />

      <button
        type="button"
        onClick={handleFileSelect}
        disabled={disabled || isUploading || Boolean(maxFiles && currentFiles.length >= maxFiles)}
        className={`
          p-2 rounded-lg border transition-colors
          ${disabled || isUploading || Boolean(maxFiles && currentFiles.length >= maxFiles)
            ? 'border-gray-200 text-gray-300 cursor-not-allowed'
            : 'border-gray-300 text-gray-500 hover:border-gray-400 hover:text-gray-700 hover:bg-gray-50'
          }
        `}
        title={isUploading ? "Upload in progress..." : "Attach file"}
      >
        {isUploading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Paperclip className="w-4 h-4" />
        )}
      </button>

      {currentFiles.length > 0 && (
        <div className="flex items-center space-x-1">
          {currentFiles.map((fileUrl, index) => {
            const filename = getFileName(fileUrl);
            return (
              <div
                key={index}
                className="inline-flex items-center px-2 py-1 bg-blue-50 border border-blue-200 rounded-md text-xs gap-1"
              >
                <span className="text-blue-800 max-w-16 truncate" title={filename}>
                  {filename}
                </span>
                <button
                  type="button"
                  onClick={() => handleFileView(fileUrl)}
                  className={`text-blue-600 hover:text-blue-800 transition-colors ${
                    isUploading ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  disabled={isUploading}
                  title={isUploading ? "Wait for upload to complete" : "View file"}
                >
                  <Eye className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveFile(fileUrl, index)}
                  className={`text-blue-600 hover:text-blue-800 transition-colors ${
                    isUploading ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  disabled={disabled || isUploading}
                  title={isUploading ? "Wait for upload to complete" : "Remove file"}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {isUploading && (
        <span className="text-xs text-blue-600 flex items-center gap-1">
          <Loader2 className="w-3 h-3 animate-spin" />
          Uploading...
        </span>
      )}
    </div>
  );
};

export default CompactFileUpload;