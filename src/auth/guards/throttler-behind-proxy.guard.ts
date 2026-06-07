// src/auth/guards/throttler-behind-proxy.guard.ts
import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ExecutionContext } from '@nestjs/common';

/**
 * Custom throttler guard that reads the real client IP from
 * X-Forwarded-For when the app runs behind a reverse proxy / load balancer.
 */
@Injectable()
export class ThrottlerBehindProxyGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // Prefer the leftmost IP in X-Forwarded-For (closest to the real client)
    const forwarded = req.headers?.['x-forwarded-for'];
    if (forwarded) {
      const ips = String(forwarded).split(',');
      return ips[0].trim();
    }
    return req.ip ?? req.connection?.remoteAddress ?? 'unknown';
  }
}
