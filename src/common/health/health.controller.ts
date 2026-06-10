// src/common/health/health.controller.ts
import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Health check — DB + Redis + uptime' })
  async check() {
    const start = Date.now();

    const [dbStatus, redisStatus] = await Promise.allSettled([
      this.checkDatabase(),
      this.checkRedis(),
    ]);

    const db    = dbStatus.status    === 'fulfilled' ? dbStatus.value    : { status: 'down', error: (dbStatus.reason as Error)?.message };
    const redis = redisStatus.status === 'fulfilled' ? redisStatus.value : { status: 'down', error: (redisStatus.reason as Error)?.message };

    const allHealthy = db.status === 'up' && redis.status === 'up';

    return {
      status:    allHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      responseTimeMs: Date.now() - start,
      services: { database: db, redis },
      version: process.env.npm_package_version ?? '1.0.0',
    };
  }

  private async checkDatabase(): Promise<{ status: string; latencyMs?: number }> {
    const t = Date.now();
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'up', latencyMs: Date.now() - t };
  }

  private async checkRedis(): Promise<{ status: string; latencyMs?: number }> {
    const t = Date.now();
    const key = '__health__';
    await this.cache.set(key, '1', 5000);
    await this.cache.get(key);
    return { status: 'up', latencyMs: Date.now() - t };
  }
}
