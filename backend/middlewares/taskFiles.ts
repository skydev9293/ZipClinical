import { Request, Response, NextFunction } from 'express';
import multer, { File as MulterFile } from 'multer';
import fs from 'fs';
import path from 'path';
import { ApiResponse } from '../types/auth';

declare global {
  namespace Express {
    interface Request {
      uploadedFiles?: {
        fileUrls: string[];
        files: { originalname: string; filename: string; mimetype: string; size: number }[];
      };
      files?: MulterFile[] | { [fieldname: string]: MulterFile[] };
    }
  }
}

// Create uploads directory if it doesn't exist
const createUploadDir = (dir: string) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

const taskFileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/tasks';
    createUploadDir(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const nameWithoutExt = path.parse(sanitizedName).name;
    cb(null, `${nameWithoutExt}-${uniqueSuffix}${ext}`);
  }
});

const taskFileFilter = (req: any, file: MulterFile, cb: multer.FileFilterCallback) => {
  const allowedMimes = [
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
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type: ${file.mimetype}. Allowed types: images, text files, PDFs, and Office documents.`));
  }
};

export const uploadTaskFiles = multer({
  storage: taskFileStorage,
  fileFilter: taskFileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB - increased from 10MB
    files: 10, // Allow up to 10 files per task
    fieldSize: 1024 * 1024 // 1MB
  }
}).array('files', 10);

export const processTaskFiles = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const files = req.files as MulterFile[];
    
    if (!files || files.length === 0) {
      req.uploadedFiles = {
        fileUrls: [],
        files: []
      };
      return next();
    }

    const baseUrl = `${req.protocol}://${req.get('host')}/api/v1/files`;
    const fileUrls: string[] = [];
    const uploadedFiles: { originalname: string; filename: string; mimetype: string; size: number }[] = [];

    for (const file of files) {
      const fileUrl = `${baseUrl}/${file.filename}`;
      fileUrls.push(fileUrl);
      uploadedFiles.push({
        originalname: file.originalname,
        filename: file.filename,
        mimetype: file.mimetype,
        size: file.size
      });
    }

    req.uploadedFiles = {
      fileUrls,
      files: uploadedFiles
    };

    next();
    
  } catch (error) {
    console.error('Error in task file upload middleware:', error);
    
    // Clean up uploaded files on error
    const files = req.files as MulterFile[];
    if (files && files.length > 0) {
      files.forEach(file => {
        try {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        } catch (cleanupError) {
          console.error('Error cleaning up file:', cleanupError);
        }
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error uploading task files'
    } as ApiResponse);
  }
};

export const handleTaskFileError = (error: any, req: Request, res: Response, next: NextFunction): void => {
  if (error instanceof multer.MulterError) {
    let message = 'File upload error';
    
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        message = 'File size too large. Maximum size is 50MB per file.';
        break;
      case 'LIMIT_FILE_COUNT':
        message = 'Too many files. Maximum 10 files allowed per task.';
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = 'Unexpected file field.';
        break;
      case 'LIMIT_FIELD_VALUE':
        message = 'Field value too large.';
        break;
      default:
        message = error.message;
    }
    
    res.status(400).json({
      success: false,
      message
    } as ApiResponse);
    return;
  }
  
  if (error.message && error.message.includes('Invalid file type')) {
    res.status(400).json({
      success: false,
      message: error.message
    } as ApiResponse);
    return;
  }
  
  next(error);
};

export const deleteTaskFile = (filename: string): boolean => {
  try {
    const filePath = path.join('uploads/tasks', filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
};

export const getFileFromPath = (filename: string): { exists: boolean; path?: string; stats?: fs.Stats } => {
  try {
    const filePath = path.join('uploads/tasks', filename);
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      return { exists: true, path: filePath, stats };
    }
    return { exists: false };
  } catch (error) {
    console.error('Error getting file:', error);
    return { exists: false };
  }
}; 