// src/cache/cache.module.ts
import { Module, Global, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import * as redisStore from 'cache-manager-redis-store';
import { AppCacheService } from './cache.service';

const cacheLogger = new Logger('AppCacheModule');

@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      isGlobal: true,
      useFactory: async (config: ConfigService): Promise<any> => {
        const nodeEnv = config.get<string>('NODE_ENV', 'development');
        const redisHost = config.get<string>('REDIS_HOST', 'localhost');
        const redisPort = config.get<number>('REDIS_PORT', 6379);

        // In development, fall back to in-memory cache if Redis is unavailable
        if (nodeEnv === 'development') {
          try {
            const net = await import('net');
            await new Promise<void>((resolve, reject) => {
              const socket = net.createConnection(redisPort, redisHost);
              socket.setTimeout(500);
              socket.on('connect', () => { socket.destroy(); resolve(); });
              socket.on('error', reject);
              socket.on('timeout', () => { socket.destroy(); reject(new Error('timeout')); });
            });
          } catch {
            cacheLogger.warn(
              `⚠️  Redis (${redisHost}:${redisPort}) ulanmadi — xotirada cache ishlatilmoqda`,
            );
            return { ttl: 300 };
          }
        }

        cacheLogger.log(`✅ Redis cache: ${redisHost}:${redisPort}`);
        return {
          store: redisStore,
          host: redisHost,
          port: redisPort,
          password: config.get<string>('REDIS_PASSWORD') || undefined,
          db: config.get<number>('REDIS_DB', 0),
          ttl: 300,
        };
      },
    }),
  ],
  providers: [AppCacheService],
  exports: [AppCacheService],
})
export class AppCacheModule {}
