// src/categories/categories.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppCacheService, CacheKey, TTL } from '../cache/cache.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheService: AppCacheService,
  ) {}

  // ─── Create ────────────────────────────────────────────────────────────────
  async create(dto: CreateCategoryDto) {
    const existing = await this.prisma.category.findFirst({
      where: { name: { equals: dto.name, mode: 'insensitive' } },
    });

    if (existing) {
      throw new ConflictException(
        `Category with name "${dto.name}" already exists`,
      );
    }

    const category = await this.prisma.category.create({
      data: {
        name: dto.name,
        image: dto.image ?? null,
      },
    });

    // New category → invalidate list cache
    await this.cacheService.invalidateCategories();

    this.logger.log(`Category created: "${category.name}" (${category.id})`);
    return category;
  }

  // ─── Find All (paginated + optional search) ────────────────────────────────
  async findAll(page = 1, limit = 10, search?: string) {
    const cacheKey = CacheKey.categoriesList(
      JSON.stringify({ page, limit, search }),
    );

    const cached = await this.cacheService.get<Awaited<ReturnType<typeof this.buildFindAllResult>>>(cacheKey);
    if (cached) return cached;

    const result = await this.buildFindAllResult(page, limit, search);
    await this.cacheService.set(cacheKey, result, TTL.CATEGORIES_LIST);
    return result;
  }

  private async buildFindAllResult(page: number, limit: number, search?: string) {
    const skip = (page - 1) * limit;

    const where = search
      ? { name: { contains: search, mode: 'insensitive' as const } }
      : {};

    const [categories, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.category.count({ where }),
    ]);

    return {
      data: categories,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    };
  }

  // ─── Find One ──────────────────────────────────────────────────────────────
  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with id "${id}" not found`);
    }

    return category;
  }

  // ─── Update ────────────────────────────────────────────────────────────────
  async update(id: string, dto: UpdateCategoryDto) {
    await this.findOne(id);

    if (dto.name) {
      const duplicate = await this.prisma.category.findFirst({
        where: {
          name: { equals: dto.name, mode: 'insensitive' },
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new ConflictException(
          `Category with name "${dto.name}" already exists`,
        );
      }
    }

    const updated = await this.prisma.category.update({
      where: { id },
      data: {
        ...(dto.name  !== undefined && { name:  dto.name }),
        ...(dto.image !== undefined && { image: dto.image }),
      },
    });

    // Category updated → invalidate list + any product lists (products embed category name)
    await this.cacheService.invalidateCategories();
    await this.cacheService.invalidateProducts();

    this.logger.log(`Category updated: "${updated.name}" (${updated.id})`);
    return updated;
  }

  // ─── Delete ────────────────────────────────────────────────────────────────
  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.category.delete({ where: { id } });

    await this.cacheService.invalidateCategories();
    await this.cacheService.invalidateProducts();

    this.logger.log(`Category deleted: ${id}`);
    return { message: 'Category deleted successfully' };
  }
}
