// src/products/products.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';
import { AppCacheService } from '../cache/cache.service';
import { createPrismaMock, PrismaMock } from '../prisma/prisma.service.mock';
import { ProductSort } from './dto/product-query.dto';

// ─── Fixtures ─────────────────────────────────────────────────────────────────
const mockCategory = { id: 'cat-1', name: 'Coffee', image: null };

const mockProduct = {
  id: 'prod-1',
  name: 'Espresso',
  description: 'Rich espresso',
  price: new Prisma.Decimal('3.50'),
  image: null,
  isAvailable: true,
  categoryId: 'cat-1',
  createdAt: new Date(),
  updatedAt: new Date(),
  category: mockCategory,
};

const createDto = {
  name: 'Cappuccino',
  description: 'Classic cappuccino',
  price: 4.5,
  categoryId: 'cat-1',
  isAvailable: true,
};

// ─── Cache mock ───────────────────────────────────────────────────────────────
function createCacheMock() {
  return {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    del: jest.fn().mockResolvedValue(undefined),
    invalidateProducts: jest.fn().mockResolvedValue(undefined),
    invalidateCategories: jest.fn().mockResolvedValue(undefined),
  };
}

describe('ProductsService', () => {
  let service: ProductsService;
  let prisma: PrismaMock;
  let cache: ReturnType<typeof createCacheMock>;

  beforeEach(async () => {
    prisma = createPrismaMock();
    cache = createCacheMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService,    useValue: prisma },
        { provide: AppCacheService,  useValue: cache  },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── create ───────────────────────────────────────────────────────────────
  describe('create', () => {
    it('creates a product and invalidates cache', async () => {
      prisma.category.findUnique.mockResolvedValue(mockCategory);
      prisma.product.create.mockResolvedValue(mockProduct);

      const result = await service.create(createDto);

      expect(prisma.product.create).toHaveBeenCalledTimes(1);
      expect(cache.invalidateProducts).toHaveBeenCalledTimes(1);
      expect(typeof result.price).toBe('number');
    });

    it('throws BadRequestException when category not found', async () => {
      prisma.category.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
      expect(prisma.product.create).not.toHaveBeenCalled();
    });
  });

  // ─── findAll ──────────────────────────────────────────────────────────────
  describe('findAll', () => {
    it('returns cache hit without querying DB', async () => {
      const cached = { data: [mockProduct], meta: {} };
      cache.get.mockResolvedValue(cached);

      const result = await service.findAll({ page: 1, limit: 10, sort: ProductSort.NEWEST });

      expect(result).toEqual(cached);
      expect(prisma.product.findMany).not.toHaveBeenCalled();
    });

    it('queries DB on cache miss and stores result', async () => {
      cache.get.mockResolvedValue(null);
      prisma.$transaction.mockResolvedValue([[mockProduct], 1]);

      await service.findAll({ page: 1, limit: 10, sort: ProductSort.NEWEST });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(cache.set).toHaveBeenCalledTimes(1);
    });
  });

  // ─── findOne ──────────────────────────────────────────────────────────────
  describe('findOne', () => {
    it('returns product from DB and caches it', async () => {
      cache.get.mockResolvedValue(null);
      prisma.product.findUnique.mockResolvedValue(mockProduct);

      const result = await service.findOne('prod-1');

      expect(result.id).toBe('prod-1');
      expect(cache.set).toHaveBeenCalledTimes(1);
    });

    it('returns cached product without DB query', async () => {
      cache.get.mockResolvedValue({ ...mockProduct, price: 3.5 });

      const result = await service.findOne('prod-1');

      expect(result).toBeDefined();
      expect(prisma.product.findUnique).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when product not found', async () => {
      cache.get.mockResolvedValue(null);
      prisma.product.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  // ─── update ───────────────────────────────────────────────────────────────
  describe('update', () => {
    it('updates product and invalidates cache', async () => {
      const updated = { ...mockProduct, name: 'Updated Espresso' };
      cache.get.mockResolvedValue({ ...mockProduct, price: 3.5 }); // findOne cache hit
      prisma.product.update.mockResolvedValue(updated);

      const result = await service.update('prod-1', { name: 'Updated Espresso' });

      expect(cache.invalidateProducts).toHaveBeenCalledWith('prod-1');
      expect(result.name).toBe('Updated Espresso');
    });
  });

  // ─── remove ───────────────────────────────────────────────────────────────
  describe('remove', () => {
    it('deletes product and invalidates cache', async () => {
      cache.get.mockResolvedValue({ ...mockProduct, price: 3.5 });
      prisma.product.delete.mockResolvedValue(mockProduct);

      const result = await service.remove('prod-1');

      expect(prisma.product.delete).toHaveBeenCalledWith({ where: { id: 'prod-1' } });
      expect(cache.invalidateProducts).toHaveBeenCalledWith('prod-1');
      expect(result.message).toMatch(/deleted/i);
    });

    it('throws NotFoundException when product does not exist', async () => {
      cache.get.mockResolvedValue(null);
      prisma.product.findUnique.mockResolvedValue(null);

      await expect(service.remove('ghost')).rejects.toThrow(NotFoundException);
    });
  });
});
