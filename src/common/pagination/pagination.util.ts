// src/common/pagination/pagination.util.ts

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

// ─── Constants ────────────────────────────────────────────────────────────────
export const PAGINATION_DEFAULT_PAGE  = 1;
export const PAGINATION_DEFAULT_LIMIT = 10;
export const PAGINATION_MAX_LIMIT     = 100;

// ─── Base Query DTO ───────────────────────────────────────────────────────────
/**
 * Extend this class in any module that needs pagination.
 *
 * @example
 * export class ProductQueryDto extends PaginationQueryDto {
 *   @IsOptional() @IsString()
 *   search?: string;
 * }
 */
export class PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Page number (starts at 1)',
    example: 1,
    default: PAGINATION_DEFAULT_PAGE,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = PAGINATION_DEFAULT_PAGE;

  @ApiPropertyOptional({
    description: `Items per page (max ${PAGINATION_MAX_LIMIT})`,
    example: 10,
    default: PAGINATION_DEFAULT_LIMIT,
    minimum: 1,
    maximum: PAGINATION_MAX_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGINATION_MAX_LIMIT)
  limit?: number = PAGINATION_DEFAULT_LIMIT;
}

// ─── Pagination Meta ──────────────────────────────────────────────────────────
export interface PaginationMeta {
  total:           number;
  page:            number;
  limit:           number;
  totalPages:      number;
  hasNextPage:     boolean;
  hasPreviousPage: boolean;
}

// ─── Paginated Result ─────────────────────────────────────────────────────────
export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

// ─── Prisma skip/take params ──────────────────────────────────────────────────
export interface PrismaPageParams {
  skip: number;
  take: number;
}

// ─── Core helpers ─────────────────────────────────────────────────────────────

/**
 * Converts raw page / limit values into Prisma-ready { skip, take }.
 * Clamps `take` to PAGINATION_MAX_LIMIT.
 */
export function toPrismaPage(
  page:  number = PAGINATION_DEFAULT_PAGE,
  limit: number = PAGINATION_DEFAULT_LIMIT,
): PrismaPageParams {
  const take = Math.min(Math.max(limit, 1), PAGINATION_MAX_LIMIT);
  const skip = (Math.max(page, 1) - 1) * take;
  return { skip, take };
}

/**
 * Builds a standardised PaginationMeta object.
 */
export function buildMeta(
  total: number,
  page:  number,
  take:  number,
): PaginationMeta {
  const safePage  = Math.max(page, 1);
  const totalPages = Math.ceil(total / take) || 1;

  return {
    total,
    page:            safePage,
    limit:           take,
    totalPages,
    hasNextPage:     safePage < totalPages,
    hasPreviousPage: safePage > 1,
  };
}

/**
 * Wraps data + pre-built meta into the standard PaginatedResult shape.
 */
export function paginate<T>(
  data:  T[],
  total: number,
  page:  number,
  take:  number,
): PaginatedResult<T> {
  return {
    data,
    meta: buildMeta(total, page, take),
  };
}

/**
 * All-in-one helper: accepts a Prisma-style `$transaction` result
 * [rows[], count] and query DTO, returns a ready PaginatedResult.
 *
 * @example
 * const [rows, total] = await prisma.$transaction([
 *   prisma.product.findMany({ where, skip, take, select }),
 *   prisma.product.count({ where }),
 * ]);
 * return paginateFromQuery(rows, total, query);
 */
export function paginateFromQuery<T>(
  rows:  T[],
  total: number,
  query: PaginationQueryDto,
): PaginatedResult<T> {
  const { skip: _skip, take } = toPrismaPage(query.page, query.limit);
  return paginate(rows, total, query.page ?? PAGINATION_DEFAULT_PAGE, take);
}
