import { apiClient } from '../client';

export interface FileUploadResponse {
  files: {
    originalname: string;
    filename: string;
    mimetype: string;
    size: number;
  }[];
  fileUrls: string[];
}

export interface FileInfo {
  filename: string;
  size: number;
  created: string;
  modified: string;
  isFile: boolean;
  isDirectory: boolean;
}

export class FileService {
  async uploadFiles(files: File[]): Promise<FileUploadResponse> {
    const formData = new FormData();
    
    files.forEach((file) => {
      formData.append('files', file);
    });

    const response = await apiClient.post<FileUploadResponse>('/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data!;
  }

  async deleteFile(filename: string): Promise<void> {
    const cleanFilename = this.extractFilenameFromUrl(filename);
    await apiClient.delete(`/files/${cleanFilename}`);
  }

  async getFileInfo(filename: string): Promise<FileInfo> {
    const cleanFilename = this.extractFilenameFromUrl(filename);
    const response = await apiClient.get<FileInfo>(`/files/info/${cleanFilename}`);
    return response.data!;
  }

  getFileUrl(filename: string): string {
    const cleanFilename = this.extractFilenameFromUrl(filename);
    const baseURL = process.env.NEXT_PUBLIC_API_URL || 'https://api.zipclinical.com';
    return `${baseURL}/api/v1/files/${cleanFilename}`;
  }

  // Utility method to extract filename from URL if needed
  private extractFilenameFromUrl(filenameOrUrl: string): string {
    if (filenameOrUrl.includes('/')) {
      return filenameOrUrl.split('/').pop() || filenameOrUrl;
    }
    return filenameOrUrl;
  }

  // Utility method to validate file types
  validateFileType(file: File): boolean {
    const allowedTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp',
      'image/tiff',
      'text/plain',
      'application/pdf',
      'text/csv',
      'application/json',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.openxmlformats-officedocument.presentationml.presentation', // .pptx
      'application/msword', // .doc
      'application/vnd.ms-excel', // .xls
      'application/vnd.ms-powerpoint', // .ppt
      'application/vnd.oasis.opendocument.text', // .odt
      'application/vnd.oasis.opendocument.spreadsheet', // .ods
      'application/rtf',
      'text/rtf'
    ];
    
    return allowedTypes.includes(file.type);
  }

  // Utility method to validate file size (50MB max)
  validateFileSize(file: File): boolean {
    const maxSize = 50 * 1024 * 1024; // 50MB
    return file.size <= maxSize;
  }

  // Utility method to format file size
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Utility method to get file extension
  getFileExtension(filename: string): string {
    return filename.split('.').pop()?.toLowerCase() || '';
  }

  // Utility method to check if file is image
  isImageFile(filename: string): boolean {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff'];
    return imageExtensions.includes(this.getFileExtension(filename));
  }
}

export const fileService = new FileService(); 