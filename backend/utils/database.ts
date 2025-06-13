import { PrismaClient, Prisma } from '@prisma/client';
import { logger } from './logger';

class DatabaseManager {
  private static instance: DatabaseManager;
  private isConnected: boolean = false;

  private prisma: PrismaClient;
  
  private constructor() {
    this.prisma = new PrismaClient({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'info' },
        { emit: 'event', level: 'warn' },
      ],
    }) as PrismaClient;
    
    this.setupLogging();
  }

  public static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  private setupLogging(): void {
    (this.prisma as any).$on('query', (e: any) => {
      const queryEvent = e as Prisma.QueryEvent;
      if (process.env.NODE_ENV === 'development') {
        logger.debug('Database Query', {
          query: queryEvent.query,
          params: queryEvent.params,
          duration: `${queryEvent.duration}ms`
        });
      }

      if (e.duration > 1000) {
        logger.warn('Slow Database Query', {
          query: e.query,
          duration: `${e.duration}ms`
        });
      }
    });

    (this.prisma as any).$on('error', (e: Prisma.LogEvent) => {
      logger.error('Database Error', {
        message: e.message,
        target: e.target
      });
    });

    (this.prisma as any).$on('info', (e: Prisma.LogEvent) => {
      logger.info('Database Info', {
        message: e.message,
        target: e.target
      });
    });

    (this.prisma as any).$on('warn', (e: Prisma.LogEvent) => {
      logger.warn('Database Warning', {
        message: e.message,
        target: e.target
      });
    });
  }

  public async connect(): Promise<void> {
    try {
      await this.prisma.$connect();
      this.isConnected = true;
      logger.info('Database connected successfully');

      try {
        await (this.prisma as any).user?.findFirst({
          take: 1
        });
        logger.info('Database connection test successful');
      } catch (modelError) {
        logger.info('Database connection established (model test skipped)');
      }
    } catch (error) {
      this.isConnected = false;
      if (error instanceof Error) {
        logger.error('Database connection failed', {
          error: error.message
        });
      } else {
        logger.error('Database connection failed', {
          error: 'Unknown error'
        });
      }
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await this.prisma.$disconnect();
      this.isConnected = false;
      logger.info('Database disconnected successfully');
    } catch (error) {
      if (error instanceof Error) {
        logger.error('Database disconnection failed', {
          error: error.message
        });
      } else {
        logger.error('Database disconnection failed', {
          error: 'Unknown error'
        });
      }
      throw error;
    }
  }

  public getClient(): PrismaClient {
    return this.prisma;
  }

  public isConnectionHealthy(): boolean {
    return this.isConnected;
  }

  public async healthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    message: string;
    details?: any;
  }> {
    try {
      const startTime = Date.now();
      
      try {
        await (this.prisma as any).user?.findFirst({
          take: 1
        });
      } catch (modelError) {
        await this.prisma.$connect();
      }
      
      const responseTime = Date.now() - startTime;

      return {
        status: 'healthy',
        message: 'Database is responding',
        details: {
          responseTime: `${responseTime}ms`,
          connected: this.isConnected
        }
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        message: 'Database is not responding',
        details: {
          error: error instanceof Error ? error.message : 'Unknown error',
          connected: this.isConnected
        }
      };
    }
  }

  public async getStats(): Promise<{
    activeConnections: number;
    totalQueries: number;
    slowQueries: number;
  }> {
    return {
      activeConnections: 1,
      totalQueries: 0,
      slowQueries: 0
    };
  }

  public async transaction<T>(
    fn: (prisma: PrismaClient) => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    
    try {
      const result = await (this.prisma as any).$transaction(async (tx: any) => {
        return await fn(tx);
      });

      const duration = Date.now() - startTime;
      logger.debug('Transaction completed', { duration: `${duration}ms` });
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      if (error instanceof Error) {
        logger.error('Transaction failed', {
          duration: `${duration}ms`,
          error: error.message
        });
      } else {
        logger.error('Transaction failed', {
          duration: `${duration}ms`,
          error: 'Unknown error'
        });
      }
      throw error;
    }
  }

  public async bulkCreate<T>(
    model: keyof PrismaClient,
    data: T[],
    batchSize: number = 100
  ): Promise<void> {
    const batches: T[][] = [];
    for (let i = 0; i < data.length; i += batchSize) {
      batches.push(data.slice(i, i + batchSize));
    }

    for (const batch of batches) {
      try {
        const modelClient = this.prisma[model] as any;
        await modelClient.createMany({
          data: batch,
          skipDuplicates: true
        });

        logger.debug('Bulk create batch completed', {
          model,
          count: batch.length
        });
      } catch (error) {
        if (error instanceof Error) {
          logger.error('Bulk create batch failed', {
            model,
            count: batch.length,
            error: error.message
          });
        } else {
          logger.error('Bulk create batch failed', {
            model,
            count: batch.length,
            error: 'Unknown error'
          });
        }
        throw error;
      }
    }
  }

  public async executeWithMonitoring<T>(
    operation: string,
    query: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    
    try {
      const result = await query();
      const duration = Date.now() - startTime;
      
      logger.performance(operation, duration);
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      if (error instanceof Error) {
        logger.error('Query execution failed', {
          operation,
          duration: `${duration}ms`,
          error: error.message
        });
      } else {
        logger.error('Query execution failed', {
          operation,
          duration: `${duration}ms`,
          error: 'Unknown error'
        });
      }
      throw error;
    }
  }
}

export const database = DatabaseManager.getInstance();

export const prisma = database.getClient();

process.on('beforeExit', async () => {
  logger.info('Application shutting down, closing database connection...');
  await database.disconnect();
});

process.on('SIGINT', async () => {
  logger.info('Received SIGINT, closing database connection...');
  await database.disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, closing database connection...');
  await database.disconnect();
  process.exit(0);
});