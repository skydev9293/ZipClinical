import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { deleteTaskFile, getFileFromPath } from '../middlewares/taskFiles';

// Upload files endpoint
export const uploadFiles = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const uploadedFiles = req.uploadedFiles;
  
  if (!uploadedFiles || uploadedFiles.fileUrls.length === 0) {
    responseHandler.error(res, 'No files uploaded', 400);
    return;
  }

  responseHandler.success(res, 'Files uploaded successfully', {
    files: uploadedFiles.files,
    fileUrls: uploadedFiles.fileUrls
  });
});

// Serve/download files endpoint
export const serveFile = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { filename } = req.params;
  
  if (!filename) {
    responseHandler.error(res, 'Filename is required', 400);
    return;
  }

  const fileInfo = getFileFromPath(filename);
  
  if (!fileInfo.exists || !fileInfo.path || !fileInfo.stats) {
    responseHandler.error(res, 'File not found', 404);
    return;
  }

  // Set appropriate headers
  const ext = path.extname(filename).toLowerCase();
  let contentType = 'application/octet-stream';
  
  const mimeTypes: { [key: string]: string } = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.bmp': 'image/bmp',
    '.tiff': 'image/tiff',
    '.txt': 'text/plain',
    '.csv': 'text/csv',
    '.json': 'application/json',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.doc': 'application/msword',
    '.xls': 'application/vnd.ms-excel',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.odt': 'application/vnd.oasis.opendocument.text',
    '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
    '.rtf': 'application/rtf'
  };

  if (mimeTypes[ext]) {
    contentType = mimeTypes[ext];
  }

  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', fileInfo.stats.size);
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  
  // Cache headers for performance
  res.setHeader('Cache-Control', 'public, max-age=3600'); // 1 hour
  res.setHeader('ETag', `"${fileInfo.stats.mtime.getTime()}-${fileInfo.stats.size}"`);

  // Stream the file
  const fileStream = fs.createReadStream(fileInfo.path);
  fileStream.pipe(res);
  
  fileStream.on('error', (error) => {
    console.error('Error streaming file:', error);
    if (!res.headersSent) {
      responseHandler.error(res, 'Error serving file', 500);
    }
  });
});

// Delete file endpoint
export const deleteFile = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { filename } = req.params;
  
  if (!filename) {
    responseHandler.error(res, 'Filename is required', 400);
    return;
  }

  const deleted = deleteTaskFile(filename);
  
  if (deleted) {
    responseHandler.success(res, 'File deleted successfully', {
      filename
    });
  } else {
    responseHandler.error(res, 'File not found or could not be deleted', 404);
  }
});

// Get file info endpoint
export const getFileInfo = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { filename } = req.params;
  
  if (!filename) {
    responseHandler.error(res, 'Filename is required', 400);
    return;
  }

  const fileInfo = getFileFromPath(filename);
  
  if (!fileInfo.exists || !fileInfo.stats) {
    responseHandler.error(res, 'File not found', 404);
    return;
  }

  responseHandler.success(res, 'File information retrieved successfully', {
    filename,
    size: fileInfo.stats.size,
    created: fileInfo.stats.birthtime,
    modified: fileInfo.stats.mtime,
    isFile: fileInfo.stats.isFile(),
    isDirectory: fileInfo.stats.isDirectory()
  });
}); 