// src/products/dto/product-query.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsBoolean,
  IsNumber,
  IsUUID,
  Min,
  IsEnum,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

/**
 * Sort presets exposed on GET /products
 *
 * newest     → createdAt DESC  (default)
 * oldest     → createdAt ASC
 * price_asc  → price ASC
 * price_desc → price DESC
 */
export enum ProductSort {
  NEWEST = 'newest',
  OLDEST = 'oldest',
  PRICE_ASC = 'price_asc',
  PRICE_DESC = 'price_desc',
}

/** Maps each sort preset to a Prisma orderBy clause */
export const SORT_MAP: Record<
  ProductSort,
  { field: string; direction: 'asc' | 'desc' }
> = {
  [ProductSort.NEWEST]:     { field: 'createdAt', direction: 'desc' },
  [ProductSort.OLDEST]:     { field: 'createdAt', direction: 'asc'  },
  [ProductSort.PRICE_ASC]:  { field: 'price',     direction: 'asc'  },
  [ProductSort.PRICE_DESC]: { field: 'price',     direction: 'desc' },
};

export class ProductQueryDto {
  // ─── Pagination ───────────────────────────────────────────────
  @ApiPropertyOptional({ example: 1, description: 'Page number (default: 1)', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10, description: 'Items per page (max: 100)', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 10;

  // ─── Search ───────────────────────────────────────────────────
  @ApiPropertyOptional({
    example: 'latte',
    description: 'Search by product name (case-insensitive, partial match)',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  search?: string;

  // ─── Category filter ──────────────────────────────────────────
  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Filter by category UUID',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  // ─── Price range ──────────────────────────────────────────────
  @ApiPropertyOptional({ example: 10000, description: 'Minimum price (inclusive)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ example: 50000, description: 'Maximum price (inclusive)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  // ─── Availability ─────────────────────────────────────────────
  @ApiPropertyOptional({
    example: true,
    description: 'Filter by availability (true = available only, false = unavailable only)',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true')  return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  isAvailable?: boolean;

  // ─── Sort preset ──────────────────────────────────────────────
  @ApiPropertyOptional({
    example: ProductSort.NEWEST,
    description: 'Sort order preset',
    enum: ProductSort,
    default: ProductSort.NEWEST,
  })
  @IsOptional()
  @IsEnum(ProductSort)
  sort?: ProductSort = ProductSort.NEWEST;
}
