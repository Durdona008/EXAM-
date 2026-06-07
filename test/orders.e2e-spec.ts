// test/orders.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { Prisma, Role, OrderStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('Orders (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;
  let productId: string;
  let categoryId: string;
  let orderId: string;

  const admin = { email: `e2e-admin-ord-${Date.now()}@test.com`, username: `adminord${Date.now()}`, password: 'Admin@E2E123' };
  const user  = { email: `e2e-user-ord-${Date.now()}@test.com`,  username: `userord${Date.now()}`,  password: 'User@E2E1234' };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);

    // Seed users
    const ah = await bcrypt.hash(admin.password, 10);
    const uh = await bcrypt.hash(user.password, 10);
    await prisma.user.create({ data: { ...admin, password: ah, role: Role.ADMIN, isActive: true, isVerified: true } });
    await prisma.user.create({ data: { ...user,  password: uh, isActive: true, isVerified: true } });

    // Tokens
    adminToken = (await request(app.getHttpServer()).post('/api/v1/auth/login').send({ emailOrUsername: admin.email, password: admin.password })).body.data.accessToken;
    userToken  = (await request(app.getHttpServer()).post('/api/v1/auth/login').send({ emailOrUsername: user.email,  password: user.password  })).body.data.accessToken;

    // Seed category + product
    const cat = await prisma.category.create({ data: { name: `OrderCat-${Date.now()}` } });
    categoryId = cat.id;
    const prod = await prisma.product.create({
      data: { name: 'Test Item', price: new Prisma.Decimal('5.00'), categoryId, isAvailable: true },
    });
    productId = prod.id;
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { user: { email: user.email } } }).catch(() => {});
    await prisma.product.deleteMany({ where: { id: productId } }).catch(() => {});
    await prisma.category.deleteMany({ where: { id: categoryId } }).catch(() => {});
    await prisma.user.deleteMany({ where: { email: { in: [admin.email, user.email] } } }).catch(() => {});
    await app.close();
  });

  describe('POST /api/v1/orders', () => {
    it('201 — user creates order', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ items: [{ productId, quantity: 2 }] })
        .expect(201);

      expect(res.body.data.totalPrice).toBe(10);
      expect(res.body.data.status).toBe(OrderStatus.PENDING);
      orderId = res.body.data.id;
    });

    it('404 — nonexistent product', () =>
      request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ items: [{ productId: 'nonexistent', quantity: 1 }] })
        .expect(404));

    it('401 — requires authentication', () =>
      request(app.getHttpServer())
        .post('/api/v1/orders')
        .send({ items: [{ productId, quantity: 1 }] })
        .expect(401));
  });

  describe('GET /api/v1/orders/my', () => {
    it('200 — returns user own orders', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/orders/my')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/v1/orders/:id', () => {
    it('200 — user can view own order', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/orders/${orderId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.data.id).toBe(orderId);
    });

    it('403 — user cannot view another user\'s order via admin route', async () => {
      // Create a second user and try to access first user's order
      const other = { email: `e2e-other-${Date.now()}@test.com`, username: `otherusr${Date.now()}`, password: 'Other@Pass123' };
      const oh = await bcrypt.hash(other.password, 10);
      await prisma.user.create({ data: { ...other, password: oh, isActive: true, isVerified: true } });
      const otherToken = (await request(app.getHttpServer()).post('/api/v1/auth/login').send({ emailOrUsername: other.email, password: other.password })).body.data.accessToken;

      await request(app.getHttpServer())
        .get(`/api/v1/orders/${orderId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(403);

      await prisma.user.deleteMany({ where: { email: other.email } }).catch(() => {});
    });

    it('404 — order not found', () =>
      request(app.getHttpServer())
        .get('/api/v1/orders/nonexistent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404));
  });

  describe('PATCH /api/v1/orders/:id/status', () => {
    it('200 — admin transitions PENDING → ACCEPTED', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: OrderStatus.ACCEPTED })
        .expect(200);

      expect(res.body.data.status).toBe(OrderStatus.ACCEPTED);
    });

    it('400 — invalid status transition', () =>
      request(app.getHttpServer())
        .patch(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: OrderStatus.PENDING }) // cannot go back
        .expect(400));

    it('403 — user cannot update order status', () =>
      request(app.getHttpServer())
        .patch(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: OrderStatus.PREPARING })
        .expect(403));
  });
});
