import { Request } from 'express';

export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG'
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  meta?: Record<string, any>;
  requestId?: string;
  userId?: string;
  companyId?: string;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';

  private formatMessage(level: LogLevel, message: string, meta?: Record<string, any>): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...(meta && { meta })
    };
  }

  private output(logEntry: LogEntry): void {
    if (this.isDevelopment) {
      const color = this.getColor(logEntry.level);
      console.log(
        `${color}[${logEntry.timestamp}] ${logEntry.level}${this.resetColor()}: ${logEntry.message}`,
        logEntry.meta ? logEntry.meta : ''
      );
    } else {
      console.log(JSON.stringify(logEntry));
    }
  }

  private getColor(level: LogLevel): string {
    const colors = {
      [LogLevel.ERROR]: '\x1b[31m',
      [LogLevel.WARN]: '\x1b[33m',
      [LogLevel.INFO]: '\x1b[36m',
      [LogLevel.DEBUG]: '\x1b[37m'
    };
    return colors[level] || '';
  }

  private resetColor(): string {
    return '\x1b[0m';
  }

  error(message: string, meta?: Record<string, any>): void {
    const logEntry = this.formatMessage(LogLevel.ERROR, message, meta);
    this.output(logEntry);
  }

  warn(message: string, meta?: Record<string, any>): void {
    const logEntry = this.formatMessage(LogLevel.WARN, message, meta);
    this.output(logEntry);
  }

  info(message: string, meta?: Record<string, any>): void {
    const logEntry = this.formatMessage(LogLevel.INFO, message, meta);
    this.output(logEntry);
  }

  debug(message: string, meta?: Record<string, any>): void {
    if (this.isDevelopment) {
      const logEntry = this.formatMessage(LogLevel.DEBUG, message, meta);
      this.output(logEntry);
    }
  }

  request(req: Request, message: string, meta?: Record<string, any>): void {
    const requestMeta = {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: req.user?.userId,
      companyId: req.user?.companyId,
      ...meta
    };

    this.info(`[REQUEST] ${message}`, requestMeta);
  }

  auth(action: string, email?: string, success: boolean = true, meta?: Record<string, any>): void {
    const authMeta = {
      action,
      email,
      success,
      ...meta
    };

    if (success) {
      this.info(`[AUTH] ${action} successful`, authMeta);
    } else {
      this.warn(`[AUTH] ${action} failed`, authMeta);
    }
  }

  database(operation: string, table: string, success: boolean = true, meta?: Record<string, any>): void {
    const dbMeta = {
      operation,
      table,
      success,
      ...meta
    };

    if (success) {
      this.debug(`[DB] ${operation} on ${table}`, dbMeta);
    } else {
      this.error(`[DB] ${operation} on ${table} failed`, dbMeta);
    }
  }

  security(event: string, severity: 'low' | 'medium' | 'high', meta?: Record<string, any>): void {
    const securityMeta = {
      event,
      severity,
      ...meta
    };

    if (severity === 'high') {
      this.error(`[SECURITY] ${event}`, securityMeta);
    } else if (severity === 'medium') {
      this.warn(`[SECURITY] ${event}`, securityMeta);
    } else {
      this.info(`[SECURITY] ${event}`, securityMeta);
    }
  }

  performance(operation: string, duration: number, meta?: Record<string, any>): void {
    const perfMeta = {
      operation,
      duration: `${duration}ms`,
      ...meta
    };

    if (duration > 1000) {
      this.warn(`[PERF] Slow operation: ${operation}`, perfMeta);
    } else {
      this.debug(`[PERF] ${operation}`, perfMeta);
    }
  }

  email(type: string, recipient: string, success: boolean = true, meta?: Record<string, any>): void {
    const emailMeta = {
      type,
      recipient,
      success,
      ...meta
    };

    if (success) {
      this.info(`[EMAIL] ${type} sent to ${recipient}`, emailMeta);
    } else {
      this.error(`[EMAIL] Failed to send ${type} to ${recipient}`, emailMeta);
    }
  }

  response(req: Request, statusCode: number, duration: number): void {
    const responseMeta = {
      method: req.method,
      url: req.originalUrl,
      statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userId: req.user?.userId,
      companyId: req.user?.companyId
    };

    if (statusCode >= 500) {
      this.error(`[RESPONSE] ${req.method} ${req.originalUrl}`, responseMeta);
    } else if (statusCode >= 400) {
      this.warn(`[RESPONSE] ${req.method} ${req.originalUrl}`, responseMeta);
    } else {
      this.info(`[RESPONSE] ${req.method} ${req.originalUrl}`, responseMeta);
    }
  }
}

export const logger = new Logger();

export const requestLogger = (req: Request, res: any, next: any): void => {
  const startTime = Date.now();

  logger.request(req, 'Incoming request');

  const originalJson = res.json;
  res.json = function(body: any) {
    const duration = Date.now() - startTime;
    logger.response(req, res.statusCode, duration);
    originalJson.call(this, body);
  };

  next();
};

export const errorLogger = (err: any, req: Request, res: any, next: any): void => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
    body: req.body,
    params: req.params,
    query: req.query,
    headers: req.headers,
    userId: req.user?.userId,
    companyId: req.user?.companyId
  });

  next(err);
};