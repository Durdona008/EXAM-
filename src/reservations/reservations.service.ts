// src/reservations/reservations.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma, ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationStatusDto } from './dto/update-reservation-status.dto';
import { ReservationQueryDto } from './dto/reservation-query.dto';
import { toPrismaPage, paginateFromQuery } from '../common/pagination';
import { NotificationService } from '../notifications/notification.service';

// ─── Reusable select shape ────────────────────────────────────────────────────
const RESERVATION_SELECT = {
  id:              true,
  fullName:        true,
  phone:           true,
  guestsCount:     true,
  reservationDate: true,
  reservationTime: true,
  specialRequest:  true,
  status:          true,
  createdAt:       true,
} satisfies Prisma.ReservationSelect;

@Injectable()
export class ReservationsService {
  private readonly logger = new Logger(ReservationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  // ─── Create ───────────────────────────────────────────────────────────────
  async create(dto: CreateReservationDto) {
    const reservationDate = new Date(dto.reservationDate);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (reservationDate < today) {
      throw new BadRequestException('Reservation date cannot be in the past');
    }

    const reservation = await this.prisma.reservation.create({
      data: {
        fullName:        dto.fullName,
        phone:           dto.phone,
        guestsCount:     dto.guestsCount,
        reservationDate,
        reservationTime: dto.reservationTime,
        specialRequest:  dto.specialRequest ?? null,
        status:          ReservationStatus.PENDING,
      },
      select: RESERVATION_SELECT,
    });

    this.logger.log(
      `Reservation created: "${reservation.fullName}" for ${dto.reservationDate} ${dto.reservationTime} (${reservation.id})`,
    );

    // Send confirmation email if email address was provided
    if (dto.email) {
      this.notificationService
        .sendReservationConfirmation({
          to:              dto.email,
          fullName:        reservation.fullName,
          reservationDate: dto.reservationDate,
          reservationTime: reservation.reservationTime,
          guestsCount:     reservation.guestsCount,
          reservationId:   reservation.id,
          specialRequest:  reservation.specialRequest ?? undefined,
        })
        .catch(() => { /* logged inside NotificationService */ });
    }

    return reservation;
  }

  // ─── Find All ─────────────────────────────────────────────────────────────
  async findAll(query: ReservationQueryDto) {
    const { status, dateFrom, dateTo } = query;
    const { skip, take } = toPrismaPage(query.page, query.limit);

    const where: Prisma.ReservationWhereInput = {
      ...(status && { status }),
      ...((dateFrom || dateTo) && {
        reservationDate: {
          ...(dateFrom && { gte: new Date(dateFrom) }),
          ...(dateTo   && { lte: new Date(dateTo)   }),
        },
      }),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.reservation.findMany({
        where,
        skip,
        take,
        orderBy: [{ reservationDate: 'asc' }, { reservationTime: 'asc' }],
        select: RESERVATION_SELECT,
      }),
      this.prisma.reservation.count({ where }),
    ]);

    return paginateFromQuery(rows, total, query);
  }

  // ─── Find One ─────────────────────────────────────────────────────────────
  async findOne(id: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      select: RESERVATION_SELECT,
    });

    if (!reservation) {
      throw new NotFoundException(`Reservation with id "${id}" not found`);
    }

    return reservation;
  }

  // ─── Update Status ────────────────────────────────────────────────────────
  async updateStatus(id: string, dto: UpdateReservationStatusDto) {
    const existing = await this.findOne(id);

    if (
      existing.status === ReservationStatus.CANCELLED ||
      existing.status === ReservationStatus.COMPLETED
    ) {
      throw new BadRequestException(
        `Cannot change status of a ${existing.status.toLowerCase()} reservation`,
      );
    }

    const updated = await this.prisma.reservation.update({
      where: { id },
      data: { status: dto.status },
      select: RESERVATION_SELECT,
    });

    this.logger.log(`Reservation ${id}: ${existing.status} → ${dto.status}`);
    return updated;
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.reservation.delete({ where: { id } });
    this.logger.log(`Reservation deleted: ${id}`);
    return { message: 'Reservation deleted successfully' };
  }
}
