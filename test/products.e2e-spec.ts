// test/products.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

describe('Products (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;
  let categoryId: string;
  let productId: string;

  const adminCreds = { email: `e2e-admin-prod-${Date.now()}@test.com`, username: `e2eadmprod${Date.now()}`, password: 'Admin@E2E123' };
  const userCreds  = { email: `e2e-user-prod-${Date.now()}@test.com`,  username: `e2eusrprod${Date.now()}`,  password: 'User@E2E1234' };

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

    // Seed admin user directly
    const hashed = await bcrypt.hash(adminCreds.password, 10);
    await prisma.user.create({
      data: { ...adminCreds, password: hashed, role: Role.ADMIN, isActive: true, isVerified: true },
    });

    // Seed regular user
    const hashedUser = await bcrypt.hash(userCreds.password, 10);
    await prisma.user.create({
      data: { ...userCreds, password: hashedUser, isActive: true, isVerified: true },
    });

    // Login admin
    const adminRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ emailOrUsername: adminCreds.email, password: adminCreds.password });
    adminToken = adminRes.body.data.accessToken;

    // Login user
    const userRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ emailOrUsername: userCreds.email, password: userCreds.password });
    userToken = userRes.body.data.accessToken;

    // Create test category
    const catRes = await request(app.getHttpServer())
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `TestCat-${Date.now()}` });
    categoryId = catRes.body.data.id;
  });

  afterAll(async () => {
    if (productId) await prisma.product.deleteMany({ where: { id: productId } }).catch(() => {});
    if (categoryId) await prisma.category.deleteMany({ where: { id: categoryId } }).catch(() => {});
    await prisma.user.deleteMany({ where: { email: { in: [adminCreds.email, userCreds.email] } } }).catch(() => {});
    await app.close();
  });

  describe('POST /api/v1/products', () => {
    it('201 — admin creates product', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'E2E Espresso', price: 3.5, categoryId, isAvailable: true })
        .expect(201);

      expect(res.body.data.name).toBe('E2E Espresso');
      productId = res.body.data.id;
    });

    it('403 — regular user cannot create product', () =>
      request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hack', price: 1, categoryId })
        .expect(403));

    it('400 — missing required fields', () =>
      request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'No price' })
        .expect(400));
  });

  describe('GET /api/v1/products', () => {
    it('200 — returns product list (public)', () =>
      request(app.getHttpServer()).get('/api/v1/products').expect(200).expect((res) => {
        expect(Array.isArray(res.body.data)).toBe(true);
      }));

    it('200 — supports search query', () =>
      request(app.getHttpServer()).get('/api/v1/products?search=Espresso').expect(200));

    it('200 — filters by categoryId', () =>
      request(app.getHttpServer()).get(`/api/v1/products?categoryId=${categoryId}`).expect(200));
  });

  describe('GET /api/v1/products/:id', () => {
    it('200 — returns product by id', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/products/${productId}`)
        .expect(200);
      expect(res.body.data.id).toBe(productId);
    });

    it('404 — nonexistent product', () =>
      request(app.getHttpServer()).get('/api/v1/products/nonexistent-id').expect(404));
  });

  describe('PATCH /api/v1/products/:id', () => {
    it('200 — admin updates product', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'E2E Espresso Updated' })
        .expect(200);
      expect(res.body.data.name).toBe('E2E Espresso Updated');
    });

    it('403 — regular user cannot update', () =>
      request(app.getHttpServer())
        .patch(`/api/v1/products/${productId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hijack' })
        .expect(403));
  });

  describe('DELETE /api/v1/products/:id', () => {
    it('200 — admin deletes product', () =>
      request(app.getHttpServer())
        .delete(`/api/v1/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .then(() => { productId = ''; }));

    it('403 — regular user cannot delete', async () => {
      // Create another product to attempt deletion
      const p = await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Delete Target', price: 2, categoryId });
      const tempId = p.body.data.id;

      await request(app.getHttpServer())
        .delete(`/api/v1/products/${tempId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      await prisma.product.delete({ where: { id: tempId } }).catch(() => {});
    });
  });
});
