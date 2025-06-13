import { config } from 'dotenv';

config();

interface DatabaseConfig {
  url: string;
}

interface JWTConfig {
  secret: string;
  refreshSecret: string;
  expiresIn: string;
  refreshExpiresIn: string;
}

interface EmailConfig {
  apiKey: string;
  domain: string;
  fromEmail: string;
}

interface ServerConfig {
  port: number;
  nodeEnv: string;
  frontendUrl: string;
  corsOrigin: string | string[];
}

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  loginWindowMs: number;
  loginMaxAttempts: number;
  forgotPasswordWindowMs: number;
  forgotPasswordMaxAttempts: number;
}

interface SecurityConfig {
  bcryptSaltRounds: number;
  passwordMinLength: number;
  tokenLength: number;
}

interface AppConfig {
  database: DatabaseConfig;
  jwt: JWTConfig;
  email: EmailConfig;
  server: ServerConfig;
  rateLimit: RateLimitConfig;
  security: SecurityConfig;
}

const validateEnvVar = (name: string, value: string | undefined): string => {
  if (!value) {
    throw new Error(`Environment variable ${name} is required but not set`);
  }
  return value;
};

export const appConfig: AppConfig = {
  database: {
    url: validateEnvVar('DATABASE_URL', process.env.DATABASE_URL)
  },
  
  jwt: {
    secret: validateEnvVar('JWT_SECRET', process.env.JWT_SECRET),
    refreshSecret: validateEnvVar('REFRESH_SECRET', process.env.REFRESH_SECRET),
    expiresIn: process.env.JWT_EXPIRE || '7d',
    refreshExpiresIn: process.env.REFRESH_EXPIRE || '30d'
  },
  
  email: {
    apiKey: validateEnvVar('MAILGUN_API_KEY', process.env.MAILGUN_API_KEY),
    domain: validateEnvVar('MAILGUN_DOMAIN', process.env.MAILGUN_DOMAIN),
    fromEmail: process.env.FROM_EMAIL || `noreply@${process.env.MAILGUN_DOMAIN}`
  },
  
  server: {
    port: parseInt(process.env.PORT || '8080'),
    nodeEnv: process.env.NODE_ENV || 'development',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
    corsOrigin: process.env.CORS_ORIGIN?.split(',') || process.env.FRONTEND_URL || 'http://localhost:3000'
  },
  
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
    loginWindowMs: parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || '900000'),
    loginMaxAttempts: parseInt(process.env.LOGIN_RATE_LIMIT_MAX_ATTEMPTS || '5'),
    forgotPasswordWindowMs: parseInt(process.env.FORGOT_PASSWORD_RATE_LIMIT_WINDOW_MS || '3600000'),
    forgotPasswordMaxAttempts: parseInt(process.env.FORGOT_PASSWORD_RATE_LIMIT_MAX_ATTEMPTS || '3')
  },
  
  security: {
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '12'),
    passwordMinLength: parseInt(process.env.PASSWORD_MIN_LENGTH || '8'),
    tokenLength: parseInt(process.env.TOKEN_LENGTH || '32')
  }
};

export const isDevelopment = appConfig.server.nodeEnv === 'development';
export const isProduction = appConfig.server.nodeEnv === 'production';
export const isTesting = appConfig.server.nodeEnv === 'testing';

export const featureFlags = {
  enableEmailVerification: process.env.ENABLE_EMAIL_VERIFICATION !== 'false',
  enableTeamInvitations: process.env.ENABLE_TEAM_INVITATIONS !== 'false',
  enablePasswordReset: process.env.ENABLE_PASSWORD_RESET !== 'false',
  enableRateLimiting: process.env.ENABLE_RATE_LIMITING !== 'false',
  enableAuditLogging: process.env.ENABLE_AUDIT_LOGGING === 'true',
  enableMetrics: process.env.ENABLE_METRICS === 'true'
};

export const databaseOptions = {
  maxRetries: parseInt(process.env.DB_MAX_RETRIES || '3'),
  retryDelay: parseInt(process.env.DB_RETRY_DELAY || '1000'),
  connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '10000'),
  queryTimeout: parseInt(process.env.DB_QUERY_TIMEOUT || '30000')
};

export const emailTemplateConfig = {
  baseUrl: appConfig.server.frontendUrl,
  supportEmail: process.env.SUPPORT_EMAIL || 'support@example.com',
  companyName: process.env.COMPANY_NAME || 'Your Company',
  logoUrl: process.env.COMPANY_LOGO_URL || ''
};

export const validateConfig = (): void => {
  const requiredConfigs = [
    { name: 'DATABASE_URL', value: appConfig.database.url },
    { name: 'JWT_SECRET', value: appConfig.jwt.secret },
    { name: 'REFRESH_SECRET', value: appConfig.jwt.refreshSecret },
    { name: 'MAILGUN_API_KEY', value: appConfig.email.apiKey },
    { name: 'MAILGUN_DOMAIN', value: appConfig.email.domain }
  ];

  for (const { name, value } of requiredConfigs) {
    if (!value) {
      throw new Error(`Required configuration ${name} is missing`);
    }
  }

  if (appConfig.jwt.secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  if (appConfig.jwt.refreshSecret.length < 32) {
    throw new Error('REFRESH_SECRET must be at least 32 characters long');
  }

  if (isNaN(appConfig.server.port) || appConfig.server.port < 1 || appConfig.server.port > 65535) {
    throw new Error('PORT must be a valid port number (1-65535)');
  }

  console.log('✅ Configuration validation passed');
};

export const {
  database: databaseConfig,
  jwt: jwtConfig,
  email: emailConfig,
  server: serverConfig,
  rateLimit: rateLimitConfig,
  security: securityConfig
} = appConfig;