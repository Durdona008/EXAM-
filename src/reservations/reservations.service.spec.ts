// src/reservations/reservations.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ReservationStatus } from '@prisma/client';

import { ReservationsService } from './reservations.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notifications/notification.service';
import { createPrismaMock, PrismaMock } from '../prisma/prisma.service.mock';

// ─── Fixtures ─────────────────────────────────────────────────────────────────
const RESERVATION_ID = 'res-1';

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
}

function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

function makeReservation(overrides: Partial<Record<string, any>> = {}) {
  return {
    id: RESERVATION_ID,
    fullName: 'Alice Smith',
    phone: '+1234567890',
    guestsCount: 2,
    reservationDate: new Date(tomorrow()),
    reservationTime: '18:00',
    specialRequest: null,
    status: ReservationStatus.PENDING,
    createdAt: new Date(),
    ...overrides,
  };
}

const createDto = {
  fullName: 'Alice Smith',
  phone: '+1234567890',
  guestsCount: 2,
  reservationDate: tomorrow(),
  reservationTime: '18:00',
};

describe('ReservationsService', () => {
  let service: ReservationsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReservationsService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: NotificationService,
          useValue: {
            sendReservationConfirmation: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<ReservationsService>(ReservationsService);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── create ───────────────────────────────────────────────────────────────
  describe('create', () => {
    it('creates reservation with valid future date', async () => {
      prisma.reservation.create.mockResolvedValue(makeReservation());

      const result = await service.create(createDto);

      expect(prisma.reservation.create).toHaveBeenCalledTimes(1);
      expect(result.id).toBe(RESERVATION_ID);
      expect(result.status).toBe(ReservationStatus.PENDING);
    });

    it('throws BadRequestException for past date', async () => {
      await expect(
        service.create({ ...createDto, reservationDate: yesterday() }),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.reservation.create).not.toHaveBeenCalled();
    });
  });

  // ─── findAll ──────────────────────────────────────────────────────────────
  describe('findAll', () => {
    it('returns paginated reservations', async () => {
      prisma.$transaction.mockResolvedValue([[makeReservation()], 1]);

      const result = await service.findAll({ page: 1, limit: 10 } as any);

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('filters by status when provided', async () => {
      prisma.$transaction.mockResolvedValue([[], 0]);

      await service.findAll({ page: 1, limit: 10, status: ReservationStatus.CONFIRMED } as any);

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });
  });

  // ─── findOne ──────────────────────────────────────────────────────────────
  describe('findOne', () => {
    it('returns reservation by id', async () => {
      prisma.reservation.findUnique.mockResolvedValue(makeReservation());

      const result = await service.findOne(RESERVATION_ID);
      expect(result.id).toBe(RESERVATION_ID);
    });

    it('throws NotFoundException when not found', async () => {
      prisma.reservation.findUnique.mockResolvedValue(null);

      await expect(service.findOne('ghost')).rejects.toThrow(NotFoundException);
    });
  });

  // ─── updateStatus ─────────────────────────────────────────────────────────
  describe('updateStatus', () => {
    it('confirms a pending reservation', async () => {
      prisma.reservation.findUnique.mockResolvedValue(makeReservation());
      prisma.reservation.update.mockResolvedValue(
        makeReservation({ status: ReservationStatus.CONFIRMED }),
      );

      const result = await service.updateStatus(RESERVATION_ID, {
        status: ReservationStatus.CONFIRMED,
      });

      expect(result.status).toBe(ReservationStatus.CONFIRMED);
    });

    it('throws BadRequestException on invalid transition', async () => {
      prisma.reservation.findUnique.mockResolvedValue(
        makeReservation({ status: ReservationStatus.CANCELLED }),
      );

      await expect(
        service.updateStatus(RESERVATION_ID, { status: ReservationStatus.CONFIRMED }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when reservation not found', async () => {
      prisma.reservation.findUnique.mockResolvedValue(null);

      await expect(
        service.updateStatus('ghost', { status: ReservationStatus.CONFIRMED }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ─── remove ───────────────────────────────────────────────────────────────
  describe('remove', () => {
    it('deletes an existing reservation', async () => {
      prisma.reservation.findUnique.mockResolvedValue(makeReservation());
      prisma.reservation.delete.mockResolvedValue({});

      const result = await service.remove(RESERVATION_ID);
      expect(result.message).toMatch(/deleted/i);
    });

    it('throws NotFoundException when reservation does not exist', async () => {
      prisma.reservation.findUnique.mockResolvedValue(null);

      await expect(service.remove('ghost')).rejects.toThrow(NotFoundException);
    });
  });
});
