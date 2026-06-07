// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ServeStaticModule } from '@nestjs/serve-static';
import { APP_GUARD } from '@nestjs/core';
import * as path from 'path';

import { AppCacheModule } from './cache/cache.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriesModule } from './categories/categories.module';
import { ProductsModule } from './products/products.module';
import { ReservationsModule } from './reservations/reservations.module';
import { OrdersModule } from './orders/orders.module';
import { ReviewsModule } from './reviews/reviews.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UploadModule } from './upload/upload.module';
import { ThrottlerBehindProxyGuard } from './auth/guards/throttler-behind-proxy.guard';

@Module({
  imports: [
    // ─── Config ─────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // ─── Rate Limiting ────────────────────────────────────────
    // Global default: 100 requests per 60 seconds
    // Auth routes override with stricter limits via @Throttle() decorator
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            name: 'global',
            ttl: config.get<number>('THROTTLE_TTL', 60000),       // ms
            limit: config.get<number>('THROTTLE_LIMIT', 100),
          },
        ],
        // Skip throttling during automated testing
        skipIf: () => config.get<string>('NODE_ENV') === 'test',
      }),
    }),

    // ─── Static file serving for uploads ────────────────────
    ServeStaticModule.forRoot({
      rootPath: path.join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: { index: false },
    }),

    // ─── Redis Cache (global) ─────────────────────────────────
    AppCacheModule,

    // ─── Feature Modules ─────────────────────────────────────
    PrismaModule,
    AuthModule,
    UsersModule,
    CategoriesModule,
    ProductsModule,
    ReservationsModule,
    OrdersModule,
    ReviewsModule,
    DashboardModule,
    UploadModule,
  ],
  providers: [
    // Replace the default ThrottlerGuard with the proxy-aware version
    {
      provide: APP_GUARD,
      useClass: ThrottlerBehindProxyGuard,
    },
  ],
})
export class AppModule {}
