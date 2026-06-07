// src/common/filters/http-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';

// ─── Unified error response shape ────────────────────────────────────────────
interface ErrorResponse {
  success:    false;
  statusCode: number;
  message:    string | string[];
  error:      string;
  timestamp:  string;
  path:       string;
}

// ─── Prisma error code → HTTP status + human message ─────────────────────────
const PRISMA_ERROR_MAP: Record<string, { status: number; message: string }> = {
  // Unique constraint violation  (e.g. duplicate email)
  P2002: {
    status:  HttpStatus.CONFLICT,
    message: 'A record with this value already exists',
  },
  // Record not found
  P2025: {
    status:  HttpStatus.NOT_FOUND,
    message: 'Record not found',
  },
  // Foreign key constraint failed
  P2003: {
    status:  HttpStatus.BAD_REQUEST,
    message: 'Operation violates a foreign key constraint',
  },
  // Required field missing / null constraint
  P2011: {
    status:  HttpStatus.BAD_REQUEST,
    message: 'A required field is missing',
  },
  // Value out of range for the column type
  P2020: {
    status:  HttpStatus.BAD_REQUEST,
    message: 'Value out of range for this field',
  },
  // Relation not found
  P2015: {
    status:  HttpStatus.BAD_REQUEST,
    message: 'A related record could not be found',
  },
  // Interpret error (malformed data)
  P2023: {
    status:  HttpStatus.BAD_REQUEST,
    message: 'Inconsistent column data',
  },
  // Transaction failed / deadlock
  P2034: {
    status:  HttpStatus.CONFLICT,
    message: 'Transaction failed due to a write conflict or deadlock',
  },
};

// ─── @Catch() with no argument catches EVERYTHING ────────────────────────────
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx      = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request  = ctx.getRequest<Request>();

    const body = this.buildErrorBody(exception, request.url);

    this.logger.error(
      `${request.method} ${request.url} → ${body.statusCode} [${body.error}]: ${
        Array.isArray(body.message) ? body.message.join('; ') : body.message
      }`,
      exception instanceof Error ? exception.stack : undefined,
    );

    response.status(body.statusCode).json(body);
  }

  // ─── Route each exception type to the right handler ──────────────────────
  private buildErrorBody(exception: unknown, path: string): ErrorResponse {
    const timestamp = new Date().toISOString();
    const base      = { success: false as const, timestamp, path };

    // 1. NestJS / HTTP exceptions (BadRequestException, NotFoundException, …)
    if (exception instanceof HttpException) {
      const status          = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      let message: string | string[] = exception.message;
      let error   = exception.name;

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const res = exceptionResponse as Record<string, unknown>;
        // class-validator puts an array under `message`
        if (res.message) message = res.message as string | string[];
        if (res.error)   error   = res.error as string;
      }

      return { ...base, statusCode: status, message, error };
    }

    // 2. Prisma — known query errors (P2xxx)
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const mapped = PRISMA_ERROR_MAP[exception.code];

      const status  = mapped?.status  ?? HttpStatus.BAD_REQUEST;
      const message = mapped?.message ?? `Database error (${exception.code})`;

      // Append field name for unique violations (P2002)
      const detail =
        exception.code === 'P2002' && exception.meta?.target
          ? `: ${(exception.meta.target as string[]).join(', ')}`
          : '';

      return {
        ...base,
        statusCode: status,
        message:    `${message}${detail}`,
        error:      `PrismaError(${exception.code})`,
      };
    }

    // 3. Prisma — validation errors (wrong type passed to query)
    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        ...base,
        statusCode: HttpStatus.BAD_REQUEST,
        message:    'Invalid data provided to the database query',
        error:      'PrismaValidationError',
      };
    }

    // 4. Prisma — initialization / connection errors
    if (exception instanceof Prisma.PrismaClientInitializationError) {
      return {
        ...base,
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        message:    'Database connection failed. Please try again later.',
        error:      'DatabaseConnectionError',
      };
    }

    // 5. Prisma — raw query errors
    if (exception instanceof Prisma.PrismaClientRustPanicError) {
      return {
        ...base,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message:    'An unexpected database error occurred',
        error:      'DatabaseInternalError',
      };
    }

    // 6. Generic JS errors (TypeError, RangeError, etc.)
    if (exception instanceof Error) {
      return {
        ...base,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message:    'An unexpected error occurred',
        error:      exception.name ?? 'InternalServerError',
      };
    }

    // 7. Unknown / non-Error throws
    return {
      ...base,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message:    'An unexpected error occurred',
      error:      'InternalServerError',
    };
  }
}
