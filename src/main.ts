// src/main.ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

const logger = new Logger('Bootstrap');

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug'],
    bufferLogs: true,
  });

  const configService = app.get(ConfigService);
  const port    = configService.get<number>('PORT', 3000);
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');

  // ─── Security ─────────────────────────────────────────────────────────────
  app.use(helmet({
    contentSecurityPolicy: nodeEnv === 'production',
    crossOriginEmbedderPolicy: nodeEnv === 'production',
  }));
  app.use(cookieParser());

  // ─── CORS ─────────────────────────────────────────────────────────────────
  const allowedOrigins = configService
    .get<string>('ALLOWED_ORIGINS', '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: nodeEnv === 'production'
      ? (allowedOrigins.length ? allowedOrigins : false)
      : true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });

  // ─── Trust proxy (Nginx sits in front) ───────────────────────────────────
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // ─── Global Prefix & Versioning ───────────────────────────────────────────
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI });

  // ─── Global Pipes ─────────────────────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      stopAtFirstError: false,
    }),
  );

  // ─── Global Filters & Interceptors ────────────────────────────────────────
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  // ─── Swagger (dev + staging only) ─────────────────────────────────────────
  if (nodeEnv !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('☕ Luna Brew API')
      .setDescription(
        `## Production-Ready Cafe REST API

**Features:**
- 🔑 JWT Authentication (Access + Refresh tokens)
- 🛡️ Role-Based Access Control (ADMIN / USER / MODERATOR)
- ⚡ Redis Caching (Products, Categories)
- 🔒 Rate Limiting (global + per-route)
- 📧 Email Notifications (Welcome, Reservation, Order)
- 📦 Orders with status state machine
- 📅 Reservations management
- ⭐ Product Reviews
- 📊 Admin Dashboard
- 📁 File Uploads

**Default Admin Credentials (after seed):**
- Email: \`admin@cafe.com\`
- Password: \`Admin@123456\`
        `,
      )
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'JWT',
          description: 'Enter your JWT Access Token',
          in: 'header',
        },
        'JWT-auth',
      )
      .addTag('auth', 'Authentication — register, login, refresh, logout')
      .addTag('users', 'User profile management')
      .addTag('categories', 'Product categories CRUD')
      .addTag('products', 'Products CRUD with search, filter, pagination')
      .addTag('reservations', 'Table reservation management')
      .addTag('orders', 'Order placement and status tracking')
      .addTag('reviews', 'Product reviews and ratings')
      .addTag('dashboard', 'Admin statistics dashboard')
      .addTag('upload', 'Image upload')
      .addTag('health', 'Service health check')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
        docExpansion: 'none',
        filter: true,
      },
    });

    logger.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
  }

  // ─── Graceful shutdown ────────────────────────────────────────────────────
  app.enableShutdownHooks();

  await app.listen(port, '0.0.0.0');
  logger.log(`🚀 App running on: http://localhost:${port}/api`);
  logger.log(`🌍 Environment: ${nodeEnv}`);
  logger.log(`❤️  Health: http://localhost:${port}/api/health`);

  // ─── PM2 ready signal (required for `wait_ready: true`) ──────────────────
  if (process.send) {
    process.send('ready');
  }
}

bootstrap().catch((err) => {
  logger.error('Failed to start application', err);
  process.exit(1);
});
