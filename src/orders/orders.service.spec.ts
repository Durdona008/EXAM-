// src/orders/orders.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { Prisma, OrderStatus, Role } from '@prisma/client';

import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notifications/notification.service';
import { createPrismaMock, PrismaMock } from '../prisma/prisma.service.mock';

// ─── Fixtures ─────────────────────────────────────────────────────────────────
const USER_ID   = 'user-1';
const ORDER_ID  = 'order-1';
const PRODUCT_ID = 'prod-1';

const mockProduct = {
  id: PRODUCT_ID,
  name: 'Espresso',
  price: new Prisma.Decimal('3.50'),
  isAvailable: true,
};

function makeOrder(overrides: Partial<Record<string, any>> = {}) {
  return {
    id: ORDER_ID,
    userId: USER_ID,
    totalPrice: new Prisma.Decimal('7.00'),
    status: OrderStatus.PENDING,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: { id: USER_ID, email: 'u@test.com', username: 'user', firstName: 'Test' },
    items: [
      {
        id: 'item-1',
        productId: PRODUCT_ID,
        quantity: 2,
        price: new Prisma.Decimal('3.50'),
        product: { id: PRODUCT_ID, name: 'Espresso', image: null },
      },
    ],
    ...overrides,
  };
}

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: NotificationService,
          useValue: {
            sendOrderStatusUpdate: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── create ───────────────────────────────────────────────────────────────
  describe('create', () => {
    const dto = { items: [{ productId: PRODUCT_ID, quantity: 2 }] };

    it('creates order and calculates total correctly', async () => {
      prisma.product.findMany.mockResolvedValue([mockProduct]);
      prisma.$transaction.mockImplementation(async (cb) =>
        cb({
          order: {
            create: jest.fn().mockResolvedValue(makeOrder()),
          },
        }),
      );

      const result = await service.create(USER_ID, dto);

      expect(result.id).toBe(ORDER_ID);
      expect(result.totalPrice).toBe(7.0);
    });

    it('throws NotFoundException when product does not exist', async () => {
      prisma.product.findMany.mockResolvedValue([]); // no products found

      await expect(service.create(USER_ID, dto)).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when product is unavailable', async () => {
      prisma.product.findMany.mockResolvedValue([
        { ...mockProduct, isAvailable: false },
      ]);

      await expect(service.create(USER_ID, dto)).rejects.toThrow(BadRequestException);
    });

    it('deduplicates items with same productId', async () => {
      const dtoWithDupes = {
        items: [
          { productId: PRODUCT_ID, quantity: 1 },
          { productId: PRODUCT_ID, quantity: 1 },
        ],
      };
      prisma.product.findMany.mockResolvedValue([mockProduct]);
      prisma.$transaction.mockImplementation(async (cb) =>
        cb({
          order: {
            create: jest.fn().mockResolvedValue(makeOrder()),
          },
        }),
      );

      await service.create(USER_ID, dtoWithDupes);
      // product.findMany called with unique ids only
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: { in: [PRODUCT_ID] } } }),
      );
    });
  });

  // ─── findOne ──────────────────────────────────────────────────────────────
  describe('findOne', () => {
    it('returns order for the owning user', async () => {
      prisma.order.findUnique.mockResolvedValue(makeOrder());

      const result = await service.findOne(ORDER_ID, USER_ID, Role.USER);
      expect(result.id).toBe(ORDER_ID);
    });

    it('allows ADMIN to view any order', async () => {
      prisma.order.findUnique.mockResolvedValue(makeOrder());

      const result = await service.findOne(ORDER_ID, 'other-user', Role.ADMIN);
      expect(result.id).toBe(ORDER_ID);
    });

    it('throws ForbiddenException when non-owner USER tries to access', async () => {
      prisma.order.findUnique.mockResolvedValue(makeOrder());

      await expect(service.findOne(ORDER_ID, 'other-user', Role.USER))
        .rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException when order not found', async () => {
      prisma.order.findUnique.mockResolvedValue(null);

      await expect(service.findOne('ghost', USER_ID, Role.USER))
        .rejects.toThrow(NotFoundException);
    });
  });

  // ─── updateStatus ─────────────────────────────────────────────────────────
  describe('updateStatus', () => {
    it('transitions PENDING → ACCEPTED successfully', async () => {
      prisma.order.findUnique.mockResolvedValue({ id: ORDER_ID, status: OrderStatus.PENDING });
      prisma.order.update.mockResolvedValue(makeOrder({ status: OrderStatus.ACCEPTED }));

      const result = await service.updateStatus(ORDER_ID, { status: OrderStatus.ACCEPTED });
      expect(result.status).toBe(OrderStatus.ACCEPTED);
    });

    it('throws BadRequestException for invalid transition', async () => {
      // DELIVERED is terminal — cannot transition to anything
      prisma.order.findUnique.mockResolvedValue({ id: ORDER_ID, status: OrderStatus.DELIVERED });

      await expect(service.updateStatus(ORDER_ID, { status: OrderStatus.ACCEPTED }))
        .rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when order not found', async () => {
      prisma.order.findUnique.mockResolvedValue(null);

      await expect(service.updateStatus('ghost', { status: OrderStatus.ACCEPTED }))
        .rejects.toThrow(NotFoundException);
    });
  });

  // ─── remove ───────────────────────────────────────────────────────────────
  describe('remove', () => {
    it('deletes an existing order', async () => {
      prisma.order.findUnique.mockResolvedValue({ id: ORDER_ID });
      prisma.order.delete.mockResolvedValue({});

      const result = await service.remove(ORDER_ID);
      expect(result.message).toMatch(/deleted/i);
    });

    it('throws NotFoundException when order not found', async () => {
      prisma.order.findUnique.mockResolvedValue(null);

      await expect(service.remove('ghost')).rejects.toThrow(NotFoundException);
    });
  });
});
