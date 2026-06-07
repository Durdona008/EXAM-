// test/reservations.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { Role, ReservationStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

describe('Reservations (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;
  let reservationId: string;

  const admin = { email: `e2e-admin-res-${Date.now()}@test.com`, username: `adminres${Date.now()}`, password: 'Admin@E2E123' };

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

    const ah = await bcrypt.hash(admin.password, 10);
    await prisma.user.create({ data: { ...admin, password: ah, role: Role.ADMIN, isActive: true, isVerified: true } });
    adminToken = (await request(app.getHttpServer()).post('/api/v1/auth/login').send({ emailOrUsername: admin.email, password: admin.password })).body.data.accessToken;

    // Register regular user for tests that need auth
    const userRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: `e2e-res-user-${Date.now()}@test.com`, username: `resuser${Date.now()}`, password: 'User@Pass123', firstName: 'R', lastName: 'U' });
    userToken = userRes.body.data.accessToken;
  });

  afterAll(async () => {
    await prisma.reservation.deleteMany({ where: { id: reservationId } }).catch(() => {});
    await prisma.user.deleteMany({ where: { email: { in: [admin.email] } } }).catch(() => {});
    await app.close();
  });

  describe('POST /api/v1/reservations', () => {
    const validBody = {
      fullName: 'John Doe',
      phone: '+1234567890',
      guestsCount: 2,
      reservationDate: daysFromNow(3),
      reservationTime: '19:00',
    };

    it('201 — creates reservation (public endpoint)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/reservations')
        .send(validBody)
        .expect(201);

      expect(res.body.data.status).toBe(ReservationStatus.PENDING);
      reservationId = res.body.data.id;
    });

    it('400 — rejects past date', () =>
      request(app.getHttpServer())
        .post('/api/v1/reservations')
        .send({ ...validBody, reservationDate: daysFromNow(-1) })
        .expect(400));

    it('400 — rejects missing fields', () =>
      request(app.getHttpServer())
        .post('/api/v1/reservations')
        .send({ fullName: 'Only Name' })
        .expect(400));
  });

  describe('GET /api/v1/reservations', () => {
    it('200 — admin can list all reservations', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/reservations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('403 — regular user cannot list all reservations', () =>
      request(app.getHttpServer())
        .get('/api/v1/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403));

    it('200 — filters by status', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/reservations?status=${ReservationStatus.PENDING}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const allPending = res.body.data.every((r: any) => r.status === ReservationStatus.PENDING);
      expect(allPending).toBe(true);
    });
  });

  describe('GET /api/v1/reservations/:id', () => {
    it('200 — admin retrieves reservation by id', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/reservations/${reservationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.id).toBe(reservationId);
    });

    it('404 — nonexistent reservation', () =>
      request(app.getHttpServer())
        .get('/api/v1/reservations/nonexistent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404));
  });

  describe('PATCH /api/v1/reservations/:id/status', () => {
    it('200 — admin confirms reservation', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/reservations/${reservationId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: ReservationStatus.CONFIRMED })
        .expect(200);

      expect(res.body.data.status).toBe(ReservationStatus.CONFIRMED);
    });

    it('400 — invalid status transition from CONFIRMED', () =>
      request(app.getHttpServer())
        .patch(`/api/v1/reservations/${reservationId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: ReservationStatus.PENDING })
        .expect(400));

    it('403 — regular user cannot update reservation status', () =>
      request(app.getHttpServer())
        .patch(`/api/v1/reservations/${reservationId}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: ReservationStatus.CANCELLED })
        .expect(403));
  });
});
