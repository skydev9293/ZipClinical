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

    const response = await apiClient.post<FileUploadResponse>('/files/upload', formData);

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

  private extractFilenameFromUrl(filenameOrUrl: string): string {
    if (filenameOrUrl.includes('/')) {
      return filenameOrUrl.split('/').pop() || filenameOrUrl;
    }
    return filenameOrUrl;
  }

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
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/msword',
      'application/vnd.ms-excel',
      'application/vnd.ms-powerpoint',
      'application/vnd.oasis.opendocument.text',
      'application/vnd.oasis.opendocument.spreadsheet',
      'application/rtf',
      'text/rtf'
    ];
    
    return allowedTypes.includes(file.type);
  }

  validateFileSize(file: File): boolean {
    const maxSize = 50 * 1024 * 1024;
    return file.size <= maxSize;
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  getFileExtension(filename: string): string {
    return filename.split('.').pop()?.toLowerCase() || '';
  }

  isImageFile(filename: string): boolean {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff'];
    return imageExtensions.includes(this.getFileExtension(filename));
  }
}

export const fileService = new FileService(); 