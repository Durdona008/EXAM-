// src/products/products.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppCacheService, CacheKey, TTL } from '../cache/cache.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto, SORT_MAP, ProductSort } from './dto/product-query.dto';
import { toPrismaPage, paginateFromQuery } from '../common/pagination';

// ─── Reusable select shape ────────────────────────────────────────────────────
const PRODUCT_SELECT = {
  id:          true,
  name:        true,
  description: true,
  price:       true,
  image:       true,
  isAvailable: true,
  categoryId:  true,
  createdAt:   true,
  updatedAt:   true,
  category: {
    select: { id: true, name: true, image: true },
  },
} satisfies Prisma.ProductSelect;

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheService: AppCacheService,
  ) {}

  // ─── Create ───────────────────────────────────────────────────────────────
  async create(dto: CreateProductDto) {
    await this.ensureCategoryExists(dto.categoryId);

    const product = await this.prisma.product.create({
      data: {
        name:        dto.name,
        description: dto.description ?? null,
        price:       new Prisma.Decimal(dto.price),
        image:       dto.image ?? null,
        isAvailable: dto.isAvailable ?? true,
        categoryId:  dto.categoryId,
      },
      select: PRODUCT_SELECT,
    });

    // Invalidate all product list caches
    await this.cacheService.invalidateProducts();

    this.logger.log(`Product created: "${product.name}" (${product.id})`);
    return this.serializeProduct(product);
  }

  // ─── Find All — search · filter · sort · paginate ────────────────────────
  async findAll(query: ProductQueryDto) {
    const cacheKey = CacheKey.productsList(JSON.stringify(query));

    // Try cache first
    const cached = await this.cacheService.get<ReturnType<typeof this.buildFindAllResult>>(cacheKey);
    if (cached) return cached;

    const result = await this.buildFindAllResult(query);

    await this.cacheService.set(cacheKey, result, TTL.PRODUCTS_LIST);
    return result;
  }

  private async buildFindAllResult(query: ProductQueryDto) {
    const {
      search,
      categoryId,
      isAvailable,
      minPrice,
      maxPrice,
      sort = ProductSort.NEWEST,
    } = query;

    const { skip, take } = toPrismaPage(query.page, query.limit);

    // ── WHERE ────────────────────────────────────────────────────
    const where: Prisma.ProductWhereInput = {
      ...(search     && { name: { contains: search, mode: 'insensitive' } }),
      ...(categoryId && { categoryId }),
      ...(isAvailable !== undefined && { isAvailable }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        price: {
          ...(minPrice !== undefined && { gte: new Prisma.Decimal(minPrice) }),
          ...(maxPrice !== undefined && { lte: new Prisma.Decimal(maxPrice) }),
        },
      }),
    };

    // ── ORDER BY ─────────────────────────────────────────────────
    const { field, direction } = SORT_MAP[sort];
    const orderBy: Prisma.ProductOrderByWithRelationInput = { [field]: direction };

    // ── QUERY ────────────────────────────────────────────────────
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({ where, skip, take, orderBy, select: PRODUCT_SELECT }),
      this.prisma.product.count({ where }),
    ]);

    const result = paginateFromQuery(rows.map((p) => this.serializeProduct(p)), total, query);

    return {
      ...result,
      meta: {
        ...result.meta,
        filters: {
          search:      search      ?? null,
          categoryId:  categoryId  ?? null,
          minPrice:    minPrice    ?? null,
          maxPrice:    maxPrice    ?? null,
          isAvailable: isAvailable ?? null,
          sort,
        },
      },
    };
  }

  // ─── Find One ─────────────────────────────────────────────────────────────
  async findOne(id: string) {
    const cacheKey = CacheKey.productDetail(id);

    const cached = await this.cacheService.get<ReturnType<typeof this.serializeProduct>>(cacheKey);
    if (cached) return cached;

    const product = await this.prisma.product.findUnique({
      where: { id },
      select: PRODUCT_SELECT,
    });

    if (!product) throw new NotFoundException(`Product with id "${id}" not found`);

    const result = this.serializeProduct(product);
    await this.cacheService.set(cacheKey, result, TTL.PRODUCT_DETAIL);
    return result;
  }

  // ─── Find By Category ─────────────────────────────────────────────────────
  async findByCategory(categoryId: string, query: ProductQueryDto) {
    await this.ensureCategoryExists(categoryId);
    return this.findAll({ ...query, categoryId });
  }

  // ─── Update ───────────────────────────────────────────────────────────────
  async update(id: string, dto: UpdateProductDto) {
    await this.findOne(id);
    if (dto.categoryId) await this.ensureCategoryExists(dto.categoryId);

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name        !== undefined && { name:        dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.price       !== undefined && { price:       new Prisma.Decimal(dto.price) }),
        ...(dto.image       !== undefined && { image:       dto.image }),
        ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
        ...(dto.categoryId  !== undefined && { categoryId:  dto.categoryId }),
      },
      select: PRODUCT_SELECT,
    });

    // Invalidate list cache + this product's detail cache
    await this.cacheService.invalidateProducts(id);

    this.logger.log(`Product updated: "${updated.name}" (${updated.id})`);
    return this.serializeProduct(updated);
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.product.delete({ where: { id } });

    // Invalidate list cache + detail cache for deleted product
    await this.cacheService.invalidateProducts(id);

    this.logger.log(`Product deleted: ${id}`);
    return { message: 'Product deleted successfully' };
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────
  private async ensureCategoryExists(categoryId: string) {
    const cat = await this.prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!cat) throw new BadRequestException(`Category with id "${categoryId}" does not exist`);
    return cat;
  }

  private serializeProduct(product: any) {
    return { ...product, price: parseFloat(product.price.toString()) };
  }
}
