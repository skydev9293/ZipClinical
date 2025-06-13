import { Request, Response, NextFunction } from 'express';
import multer, { File as MulterFile } from 'multer';
import fs from 'fs';
import { openAIService } from '../utils/openai';
import { ApiResponse } from '../types/auth';

import * as pdfParse from 'pdf-parse';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';

declare global {
  namespace Express {
    interface Request {
      processedFiles?: {
        contents: string[];
        originalFiles: { originalname: string; mimetype: string }[];
      };
      files?: MulterFile[] | { [fieldname: string]: MulterFile[] };
    }
  }
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/temp';
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp and random suffix
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${file.fieldname}-${uniqueSuffix}-${sanitizedName}`);
  }
});

const fileFilter = (req: any, file: MulterFile, cb: multer.FileFilterCallback) => {
  const allowedMimes = [
    // Images
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/gif',
    'image/webp',
    'image/bmp',
    'image/tiff',
    // Documents
    'text/plain',
    'application/pdf',
    'text/csv',
    'application/json',
    // Microsoft Office
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'application/vnd.openxmlformats-officedocument.presentationml.presentation', // .pptx
    'application/msword', // .doc
    'application/vnd.ms-excel', // .xls
    'application/vnd.ms-powerpoint', // .ppt
    // OpenDocument formats
    'application/vnd.oasis.opendocument.text', // .odt
    'application/vnd.oasis.opendocument.spreadsheet', // .ods
    // RTF
    'application/rtf',
    'text/rtf'
  ];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type: ${file.mimetype}. Allowed types: images, text files, PDFs, and Office documents.`));
  }
};

export const uploadFiles = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 5,
    fieldSize: 1024 * 1024 // 1MB
  }
}).array('files', 5);

const processPDF = async (filePath: string): Promise<string> => {
  try {
    const pdfBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(pdfBuffer);
    return pdfData.text;
  } catch (error) {
    throw new Error(`Failed to process PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

const processWordDocument = async (filePath: string): Promise<string> => {
  try {
    const docBuffer = fs.readFileSync(filePath);
    const result = await mammoth.extractRawText({ buffer: docBuffer });
    
    if (result.messages && result.messages.length > 0) {
      console.warn('Word document processing warnings:', result.messages);
    }
    
    return result.value;
  } catch (error) {
    throw new Error(`Failed to process Word document: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

const processExcelFile = (filePath: string): string => {
  try {
    const workbook = XLSX.readFile(filePath);
    let extractedText = '';
    
    workbook.SheetNames.forEach((sheetName, index) => {
      const worksheet = workbook.Sheets[sheetName];
      const csvData = XLSX.utils.sheet_to_csv(worksheet);
      
      extractedText += `\n--- Sheet ${index + 1}: ${sheetName} ---\n`;
      extractedText += csvData;
    });
    
    return extractedText;
  } catch (error) {
    throw new Error(`Failed to process Excel file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

const processPowerPointFile = (filePath: string): string => {
  try {
    const workbook = XLSX.readFile(filePath, { type: 'file' });
    let extractedText = '';
    
    workbook.SheetNames.forEach((sheetName, index) => {
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      extractedText += `\n--- Slide ${index + 1}: ${sheetName} ---\n`;
      data.forEach((row: any) => {
        if (Array.isArray(row) && row.length > 0) {
          extractedText += row.join(' | ') + '\n';
        }
      });
    });
    
    return extractedText || '[PowerPoint content could not be extracted - consider using a specialized PowerPoint processing library]';
  } catch (error) {
    return `[PowerPoint processing error: ${error instanceof Error ? error.message : 'Unknown error'}]`;
  }
};

export const processFiles = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const files = req.files as MulterFile[];
    
    if (!files || files.length === 0) {
      req.processedFiles = {
        contents: [],
        originalFiles: []
      };
      return next();
    }

    const fileContents: string[] = [];
    const processedFiles: { originalname: string; mimetype: string }[] = [];

    for (const file of files) {
      try {
        let content = '';
        
        if (file.mimetype.startsWith('image/')) {
          const imageBuffer = fs.readFileSync(file.path);
          const base64Image = imageBuffer.toString('base64');
          
          const caption = await openAIService.extractImageCaptionFromBase64(
            base64Image,
            file.mimetype,
            {
              detail: 'high',
              maxTokens: 300,
              customPrompt: 'Analyze this medical image and provide a detailed description focusing on any visible medical conditions, anatomical structures, or clinical findings.'
            }
          );
          
          content = `Image Analysis - "${file.originalname}":\n${caption}`;
          
        } else if (file.mimetype === 'text/plain') {
          const textContent = fs.readFileSync(file.path, 'utf-8');
          content = `Document - "${file.originalname}":\n${textContent}`;
          
        } else if (file.mimetype === 'text/csv') {
          const csvContent = fs.readFileSync(file.path, 'utf-8');
          content = `CSV Data - "${file.originalname}":\n${csvContent}`;
          
        } else if (file.mimetype === 'application/json') {
          const jsonContent = fs.readFileSync(file.path, 'utf-8');
          try {
            const jsonData = JSON.parse(jsonContent);
            content = `JSON Data - "${file.originalname}":\n${JSON.stringify(jsonData, null, 2)}`;
          } catch (jsonError) {
            content = `JSON File - "${file.originalname}" (Invalid JSON):\n${jsonContent}`;
          }
          
        } else if (file.mimetype === 'application/pdf') {
          try {
            const pdfText = await processPDF(file.path);
            content = `PDF Document - "${file.originalname}":\n${pdfText}`;
          } catch (pdfError) {
            content = `PDF Document - "${file.originalname}" (Processing Error):\n${pdfError instanceof Error ? pdfError.message : 'Unknown error'}`;
          }
          
        } else if (
          file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
          file.mimetype === 'application/msword'
        ) {
          try {
            const wordText = await processWordDocument(file.path);
            content = `Word Document - "${file.originalname}":\n${wordText}`;
          } catch (wordError) {
            content = `Word Document - "${file.originalname}" (Processing Error):\n${wordError instanceof Error ? wordError.message : 'Unknown error'}`;
          }
          
        } else if (
          file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
          file.mimetype === 'application/vnd.ms-excel'
        ) {
          try {
            const excelText = processExcelFile(file.path);
            content = `Excel Document - "${file.originalname}":\n${excelText}`;
          } catch (excelError) {
            content = `Excel Document - "${file.originalname}" (Processing Error):\n${excelError instanceof Error ? excelError.message : 'Unknown error'}`;
          }
          
        } else if (
          file.mimetype === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
          file.mimetype === 'application/vnd.ms-powerpoint'
        ) {
          try {
            const pptText = processPowerPointFile(file.path);
            content = `PowerPoint Document - "${file.originalname}":\n${pptText}`;
          } catch (pptError) {
            content = `PowerPoint Document - "${file.originalname}" (Processing Error):\n${pptError instanceof Error ? pptError.message : 'Unknown error'}`;
          }
          
        } else if (file.mimetype === 'application/rtf' || file.mimetype === 'text/rtf') {
          const rtfContent = fs.readFileSync(file.path, 'utf-8');
          const cleanText = rtfContent
            .replace(/\\[a-z]+\d*\s?/gi, '')
            .replace(/[{}]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
          content = `RTF Document - "${file.originalname}":\n${cleanText}`;
          
        } else {
          content = `File - "${file.originalname}": [${file.mimetype}] - ${file.size} bytes`;
        }

        if (content) {
          fileContents.push(content);
          processedFiles.push({ originalname: file.originalname, mimetype: file.mimetype });
        }
        
      } catch (fileError) {
        console.error(`Error processing file ${file.originalname}:`, fileError);
        
        fileContents.push(`Error processing file "${file.originalname}": ${fileError instanceof Error ? fileError.message : 'Unknown error'}`);
        processedFiles.push({ originalname: file.originalname, mimetype: file.mimetype });
      }
    }

    req.processedFiles = {
      contents: fileContents,
      originalFiles: processedFiles
    };

    next();
    
  } catch (error) {
    console.error('Error in file processing middleware:', error);
    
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
      message: 'Error processing uploaded files'
    } as ApiResponse);
  }
};

export const cleanupFiles = (req: Request, res: Response, next: NextFunction): void => {
  const originalEnd = res.end;
  const originalJson = res.json;
  
  const cleanup = () => {
    const files = req.files as MulterFile[];
    if (files && files.length > 0) {
      files.forEach(file => {
        try {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        } catch (error) {
          console.error('Error cleaning up file:', error);
        }
      });
    }
  };

  res.end = function(chunk?: any, encoding?: any) {
    cleanup();
    return originalEnd.call(this, chunk, encoding);
  };

  res.json = function(obj: any) {
    cleanup();
    return originalJson.call(this, obj);
  };

  next();
};

export const handleMulterError = (error: any, req: Request, res: Response, next: NextFunction): void => {
  if (error instanceof multer.MulterError) {
    let message = 'File upload error';
    
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        message = 'File size too large. Maximum size is 10MB per file.';
        break;
      case 'LIMIT_FILE_COUNT':
        message = 'Too many files. Maximum 5 files allowed.';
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