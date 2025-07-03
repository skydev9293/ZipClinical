import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  Upload,
  File,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Loader2,
  AlertCircle
} from 'lucide-react';

export interface UploadedFile {
  file: File;
  url?: string;
  status: 'uploading' | 'completed' | 'error';
  progress: number;
  error?: string;
}

interface FileUploadProps {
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
  label?: string;
  description?: string;
  disabled?: boolean;
  acceptedFileTypes?: Record<string, string[]>;
  className?: string;
  compact?: boolean;
  }

const DEFAULT_ACCEPTED_TYPES = {
  'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff'],
  'text/plain': ['.txt'],
  'application/pdf': ['.pdf'],
  'text/csv': ['.csv'],
  'application/json': ['.json'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
  'application/msword': ['.doc'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.ms-powerpoint': ['.ppt'],
  'application/vnd.oasis.opendocument.text': ['.odt'],
  'application/vnd.oasis.opendocument.spreadsheet': ['.ods'],
  'application/rtf': ['.rtf']
};

const FileUpload: React.FC<FileUploadProps> = ({
  currentFiles = [],
  onFilesChange,
  uploadFunction,
  deleteFunction,
  maxFiles,
  maxSize = 50 * 1024 * 1024, // 50MB default
  acceptedFileTypes = DEFAULT_ACCEPTED_TYPES,
  label = "Attachments",
  description = "Images, PDFs, Office documents",
  className = "",
  disabled = false,
  onNotification
}) => {
  const [uploadingFiles, setUploadingFiles] = useState<UploadedFile[]>([]);
  const [fileUrls, setFileUrls] = useState<string[]>(currentFiles);

  // Update internal state when currentFiles prop changes
  React.useEffect(() => {
    setFileUrls(currentFiles);
  }, [currentFiles]);

  const notify = useCallback((notification: {
    type: 'success' | 'error' | 'warning';
    title: string;
    message: string;
  }) => {
    if (onNotification) {
      onNotification(notification);
    }
  }, [onNotification]);

  const onDrop = useCallback(async (acceptedFiles: File[], rejectedFiles: any[]) => {
    // Handle rejected files
    if (rejectedFiles.length > 0) {
      const errors = rejectedFiles.map(({ file, errors }) => 
        `${file.name}: ${errors.map((e: any) => e.message).join(', ')}`
      );
      
      notify({
        type: 'error',
        title: 'File Validation Error',
        message: errors.join('; ')
      });
    }

    // Check max files limit
    if (maxFiles && (fileUrls.length + uploadingFiles.length + acceptedFiles.length) > maxFiles) {
      notify({
        type: 'error',
        title: 'Too Many Files',
        message: `Maximum ${maxFiles} files allowed`
      });
      return;
    }

    // Handle accepted files
    if (acceptedFiles.length > 0) {
      // Initialize uploading files state
      const newUploadingFiles: UploadedFile[] = acceptedFiles.map(file => ({
        file,
        progress: 0,
        status: 'uploading'
      }));

      setUploadingFiles(prev => [...prev, ...newUploadingFiles]);

      try {
        // Upload all files at once
        const response = await uploadFunction(acceptedFiles);
        
        // Update each file's status to completed
        acceptedFiles.forEach((file, index) => {
          setUploadingFiles(prev => prev.map(uf => 
            uf.file.name === file.name && uf.file.size === file.size
              ? { ...uf, status: 'completed', progress: 100, url: response.fileUrls[index] }
              : uf
          ));
        });

        // Update file URLs
        const newFileUrls = [...fileUrls, ...response.fileUrls];
        setFileUrls(newFileUrls);
        onFilesChange(newFileUrls);

        notify({
          type: 'success',
          title: 'Upload Successful',
          message: `${acceptedFiles.length} file(s) uploaded successfully`
        });

      } catch (error) {
        console.error('Error uploading files:', error);
        
        // Mark all files as failed
        acceptedFiles.forEach(file => {
          setUploadingFiles(prev => prev.map(uf => 
            uf.file.name === file.name && uf.file.size === file.size
              ? { ...uf, status: 'error', error: 'Upload failed' }
              : uf
          ));
        });

        notify({
          type: 'error',
          title: 'Upload Failed',
          message: 'Failed to upload files. Please try again.'
        });
      }
    }
  }, [fileUrls, uploadingFiles, maxFiles, uploadFunction, onFilesChange, notify]);

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    isDragAccept,
    isDragReject
  } = useDropzone({
    onDrop,
    accept: acceptedFileTypes,
    maxSize,
    multiple: maxFiles !== 1,
    disabled
  });

  const removeUploadedFile = async (fileUrl: string, index: number) => {
    if (!deleteFunction) {
      // If no delete function provided, just remove from state
      const newFileUrls = fileUrls.filter((_, i) => i !== index);
      setFileUrls(newFileUrls);
      onFilesChange(newFileUrls);
      return;
    }

    try {
      await deleteFunction(fileUrl);
      
      const newFileUrls = fileUrls.filter((_, i) => i !== index);
      setFileUrls(newFileUrls);
      onFilesChange(newFileUrls);

      // Also remove from uploading files if present
      setUploadingFiles(prev => prev.filter(uf => uf.url !== fileUrl));
      
      notify({
        type: 'success',
        title: 'File Deleted',
        message: 'File has been deleted successfully.'
      });
    } catch (error) {
      console.error('Error deleting file:', error);
      notify({
        type: 'error',
        title: 'Delete Error',
        message: 'Failed to delete file. Please try again.'
      });
    }
  };

  const removeUploadingFile = (file: File) => {
    setUploadingFiles(prev => prev.filter(uf => 
      !(uf.file.name === file.name && uf.file.size === file.size)
    ));
  };

  const handleFileView = (fileUrl: string) => {
    if (hasUploadingFiles) {
      notify({
        type: 'warning',
        title: 'File Upload in Progress',
        message: 'Please wait for the current upload to complete before viewing files.'
      });
      return;
    }
    
    try {
      window.open(fileUrl, '_blank');
    } catch (error) {
      notify({
        type: 'error',
        title: 'Cannot Open File',
        message: 'Unable to open the file. Please try again.'
      });
    }
  };

  const getDropzoneStyle = () => {
    let baseStyle = "border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200";
    
    if (disabled) {
      return `${baseStyle} border-gray-200 bg-gray-50 cursor-not-allowed`;
    }
    
    baseStyle += " cursor-pointer";
    
    if (isDragAccept) {
      return `${baseStyle} border-green-400 bg-green-50`;
    }
    if (isDragReject) {
      return `${baseStyle} border-red-400 bg-red-50`;
    }
    if (isDragActive) {
      return `${baseStyle} border-blue-400 bg-blue-50`;
    }
    
    return `${baseStyle} border-gray-300 hover:border-gray-400 hover:bg-gray-50`;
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

  const hasUploadingFiles = uploadingFiles.some(f => f.status === 'uploading');

  return (
    <div className={`space-y-4 ${className}`}>
      <label className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      
      {/* Dropzone */}
      <div {...getRootProps()} className={getDropzoneStyle()}>
        <input {...getInputProps()} />
        <Upload className={`w-8 h-8 mx-auto mb-2 ${
          isDragAccept ? 'text-green-500' :
          isDragReject ? 'text-red-500' :
          isDragActive ? 'text-blue-500' : 
          disabled ? 'text-gray-300' : 'text-gray-400'
        }`} />
        
        {disabled ? (
          <p className="text-gray-400">File upload disabled</p>
        ) : isDragActive ? (
          isDragAccept ? (
            <p className="text-green-600 font-medium">Drop files here to upload</p>
          ) : (
            <p className="text-red-600 font-medium">Some files are not supported</p>
          )
        ) : (
          <>
            <p className="text-gray-600 mb-1">
              Drag & drop files here, or click to select files
            </p>
            <p className="text-xs text-gray-500">
              {description} {maxSize && `(max ${formatFileSize(maxSize)} each)`}
              {maxFiles && ` • Maximum ${maxFiles} files`}
            </p>
          </>
        )}
      </div>

      {/* Current Files */}
      {fileUrls.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Current Files</h4>
          <div className="space-y-2">
            {fileUrls.map((fileUrl, index) => {
              const filename = getFileName(fileUrl);
              return (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                  <div className="flex items-center space-x-3">
                    <File className="w-5 h-5 text-gray-500" />
                    <span className="text-sm text-gray-700 font-medium">{filename}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleFileView(fileUrl)}
                      className={`p-1.5 rounded transition-colors ${
                        hasUploadingFiles 
                          ? 'text-gray-400 cursor-not-allowed' 
                          : 'text-blue-600 hover:text-blue-800 hover:bg-blue-100'
                      }`}
                      title={hasUploadingFiles ? "Wait for upload to complete" : "View file"}
                      disabled={hasUploadingFiles}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeUploadedFile(fileUrl, index)}
                      className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-100 rounded"
                      title="Delete file"
                      disabled={disabled}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {hasUploadingFiles && (
        <div className="text-sm text-blue-600 flex items-center">
          <Loader2 className="w-4 h-4 animate-spin mr-2" />
          Uploading files... Please wait before submitting.
        </div>
      )}
    </div>
  );
};

export default FileUpload;