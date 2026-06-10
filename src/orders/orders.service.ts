// src/orders/orders.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma, OrderStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { toPrismaPage, paginateFromQuery } from '../common/pagination';
import { NotificationService } from '../notifications/notification.service';

// ─── Valid status transitions ─────────────────────────────────────────────────
const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]:   [OrderStatus.ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]:  [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [OrderStatus.READY, OrderStatus.CANCELLED],
  [OrderStatus.READY]:     [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

// ─── Reusable select shape ────────────────────────────────────────────────────
const ORDER_SELECT = {
  id:         true,
  userId:     true,
  totalPrice: true,
  status:     true,
  createdAt:  true,
  updatedAt:  true,
  user: {
    select: { id: true, email: true, username: true, firstName: true },
  },
  items: {
    select: {
      id:        true,
      productId: true,
      quantity:  true,
      price:     true,
      product: {
        select: { id: true, name: true, image: true },
      },
    },
  },
} satisfies Prisma.OrderSelect;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  // ─── Create ───────────────────────────────────────────────────────────────
  async create(userId: string, dto: CreateOrderDto) {
    // Deduplicate items by productId
    const deduped = new Map<string, number>();
    for (const item of dto.items) {
      deduped.set(item.productId, (deduped.get(item.productId) ?? 0) + item.quantity);
    }
    const itemEntries = Array.from(deduped.entries());
    const productIds  = itemEntries.map(([id]) => id);

    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, price: true, isAvailable: true },
    });

    if (products.length !== productIds.length) {
      const found   = new Set(products.map((p) => p.id));
      const missing = productIds.filter((id) => !found.has(id));
      throw new NotFoundException(`Product(s) not found: ${missing.join(', ')}`);
    }

    const unavailable = products.filter((p) => !p.isAvailable);
    if (unavailable.length) {
      throw new BadRequestException(
        `Product(s) currently unavailable: ${unavailable.map((p) => p.name).join(', ')}`,
      );
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    let totalPrice   = new Prisma.Decimal(0);
    for (const [productId, quantity] of itemEntries) {
      totalPrice = totalPrice.add(productMap.get(productId)!.price.mul(quantity));
    }

    const order = await this.prisma.$transaction(async (tx) =>
      tx.order.create({
        data: {
          userId,
          totalPrice,
          status: OrderStatus.PENDING,
          items: {
            create: itemEntries.map(([productId, quantity]) => ({
              productId,
              quantity,
              price: productMap.get(productId)!.price,
            })),
          },
        },
        select: ORDER_SELECT,
      }),
    );

    this.logger.log(`Order created: ${order.id} by user ${userId} — total: ${totalPrice.toFixed(2)}`);
    return this.serializeOrder(order);
  }

  // ─── Find All (Admin) ─────────────────────────────────────────────────────
  async findAll(query: OrderQueryDto) {
    const { skip, take } = toPrismaPage(query.page, query.limit);

    const where: Prisma.OrderWhereInput = {
      ...(query.status && { status: query.status }),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: ORDER_SELECT,
      }),
      this.prisma.order.count({ where }),
    ]);

    return paginateFromQuery(rows.map((o) => this.serializeOrder(o)), total, query);
  }

  // ─── My Orders ────────────────────────────────────────────────────────────
  async findMyOrders(userId: string, query: OrderQueryDto) {
    const { skip, take } = toPrismaPage(query.page, query.limit);

    const where: Prisma.OrderWhereInput = {
      userId,
      ...(query.status && { status: query.status }),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: ORDER_SELECT,
      }),
      this.prisma.order.count({ where }),
    ]);

    return paginateFromQuery(rows.map((o) => this.serializeOrder(o)), total, query);
  }

  // ─── Find One ─────────────────────────────────────────────────────────────
  async findOne(id: string, requesterId: string, requesterRole: Role) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      select: ORDER_SELECT,
    });

    if (!order) throw new NotFoundException(`Order with id "${id}" not found`);

    if (requesterRole !== Role.ADMIN && order.userId !== requesterId) {
      throw new ForbiddenException('You do not have access to this order');
    }

    return this.serializeOrder(order);
  }

  // ─── Update Status ────────────────────────────────────────────────────────
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!order) throw new NotFoundException(`Order with id "${id}" not found`);

    const allowed = STATUS_TRANSITIONS[order.status];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot transition order from "${order.status}" to "${dto.status}". ` +
        `Allowed: ${allowed.length ? allowed.join(', ') : 'none (terminal state)'}`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status: dto.status },
      select: ORDER_SELECT,
    });

    this.logger.log(`Order ${id}: ${order.status} → ${dto.status}`);

    // Send order status email (non-blocking)
    const serialized = this.serializeOrder(updated);
    this.notificationService
      .sendOrderStatusUpdate({
        to: updated.user.email,
        firstName: updated.user.firstName ?? updated.user.username,
        orderId: updated.id,
        status: dto.status,
        totalPrice: serialized.totalPrice,
        items: updated.items.map((item) => ({
          name: item.product.name,
          quantity: item.quantity,
          price: parseFloat(item.price.toString()),
        })),
      })
      .catch(() => { /* logged inside NotificationService */ });

    return serialized;
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  async remove(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id }, select: { id: true } });
    if (!order) throw new NotFoundException(`Order with id "${id}" not found`);

    await this.prisma.order.delete({ where: { id } });
    this.logger.log(`Order deleted: ${id}`);
    return { message: 'Order deleted successfully' };
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────
  private serializeOrder(order: any) {
    return {
      ...order,
      totalPrice: parseFloat(order.totalPrice.toString()),
      items: order.items.map((item: any) => ({
        ...item,
        price:    parseFloat(item.price.toString()),
        subtotal: parseFloat(
          (item.price.mul ? item.price.mul(item.quantity) : item.price * item.quantity).toString(),
        ),
      })),
    };
  }
}
