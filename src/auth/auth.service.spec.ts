// src/auth/auth.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { NotificationService } from '../notifications/notification.service';
import { createPrismaMock, PrismaMock } from '../prisma/prisma.service.mock';

// ─── Fixtures ────────────────────────────────────────────────────────────────
const mockUser = {
  id: 'user-uuid-1',
  email: 'test@example.com',
  username: 'testuser',
  password: '$2b$12$hashedpassword',
  firstName: 'Test',
  lastName: 'User',
  role: Role.USER,
  isActive: true,
  isVerified: false,
  refreshToken: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const registerDto = {
  email: 'new@example.com',
  username: 'newuser',
  password: 'Password@123',
  firstName: 'New',
  lastName: 'User',
};

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: UsersService,
          useValue: { findOne: jest.fn() },
        },
        {
          provide: JwtService,
          useValue: { signAsync: jest.fn().mockResolvedValue('mock.jwt.token') },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string, def?: any) => {
              const cfg: Record<string, any> = {
                BCRYPT_SALT_ROUNDS: 10,
                JWT_ACCESS_SECRET: 'test-access-secret',
                JWT_REFRESH_SECRET: 'test-refresh-secret',
                JWT_ACCESS_EXPIRES_IN: '15m',
                JWT_REFRESH_EXPIRES_IN: '7d',
              };
              return cfg[key] ?? def;
            }),
          },
        },
        {
          provide: NotificationService,
          useValue: {
            sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── register ──────────────────────────────────────────────────────────────
  describe('register', () => {
    it('registers a new user and returns tokens', async () => {
      prisma.user.findUnique.mockResolvedValue(null); // no duplicate
      prisma.user.create.mockResolvedValue({ ...mockUser, ...registerDto });
      prisma.user.update.mockResolvedValue({});

      const result = await service.register(registerDto);

      expect(prisma.user.create).toHaveBeenCalledTimes(1);
      expect(result.user.email).toBe(registerDto.email);
      expect(result.accessToken).toBe('mock.jwt.token');
      expect((result.user as any).password).toBeUndefined();
    });

    it('throws ConflictException when email exists', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(mockUser); // email taken

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
    });

    it('throws ConflictException when username exists', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce(null)     // email ok
        .mockResolvedValueOnce(mockUser); // username taken

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
    });
  });

  // ─── validateUser ──────────────────────────────────────────────────────────
  describe('validateUser', () => {
    it('returns user when credentials are correct', async () => {
      const hashedPassword = await bcrypt.hash('Password@123', 10);
      prisma.user.findFirst.mockResolvedValue({ ...mockUser, password: hashedPassword });

      const result = await service.validateUser('testuser', 'Password@123');
      expect(result?.email).toBe(mockUser.email);
    });

    it('returns null when user not found', async () => {
      prisma.user.findFirst.mockResolvedValue(null);
      const result = await service.validateUser('nobody', 'pass');
      expect(result).toBeNull();
    });

    it('returns null when password is wrong', async () => {
      const hashedPassword = await bcrypt.hash('correct', 10);
      prisma.user.findFirst.mockResolvedValue({ ...mockUser, password: hashedPassword });

      const result = await service.validateUser('testuser', 'wrong');
      expect(result).toBeNull();
    });

    it('throws UnauthorizedException when account is inactive', async () => {
      prisma.user.findFirst.mockResolvedValue({ ...mockUser, isActive: false });

      await expect(service.validateUser('testuser', 'pass'))
        .rejects.toThrow(UnauthorizedException);
    });
  });

  // ─── login ─────────────────────────────────────────────────────────────────
  describe('login', () => {
    it('returns tokens for a valid user', async () => {
      prisma.user.update.mockResolvedValue({});

      const result = await service.login(mockUser as any);

      expect(result.accessToken).toBe('mock.jwt.token');
      expect(result.tokenType).toBe('Bearer');
      expect((result.user as any).password).toBeUndefined();
    });
  });

  // ─── logout ────────────────────────────────────────────────────────────────
  describe('logout', () => {
    it('clears refreshToken on logout', async () => {
      prisma.user.update.mockResolvedValue({});

      const result = await service.logout('user-uuid-1');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-uuid-1' },
        data: { refreshToken: null },
      });
      expect(result.message).toMatch(/logged out/i);
    });
  });

  // ─── refreshTokens ─────────────────────────────────────────────────────────
  describe('refreshTokens', () => {
    it('issues new tokens with valid refresh token', async () => {
      const rawRefresh = 'raw-refresh-token';
      const hashed = await bcrypt.hash(rawRefresh, 10);
      prisma.user.findUnique.mockResolvedValue({ ...mockUser, refreshToken: hashed });
      prisma.user.update.mockResolvedValue({});

      const result = await service.refreshTokens('user-uuid-1', rawRefresh);
      expect(result.accessToken).toBe('mock.jwt.token');
    });

    it('throws when no user or no stored token', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.refreshTokens('x', 'token')).rejects.toThrow(UnauthorizedException);
    });

    it('throws and clears tokens on token mismatch', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...mockUser, refreshToken: 'wronghash' });
      prisma.user.update.mockResolvedValue({});

      await expect(service.refreshTokens('user-uuid-1', 'bad-token')).rejects.toThrow(UnauthorizedException);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-uuid-1' },
        data: { refreshToken: null },
      });
    });
  });

  // ─── changePassword ────────────────────────────────────────────────────────
  describe('changePassword', () => {
    it('changes password successfully', async () => {
      const current = 'Current@123';
      const hashed = await bcrypt.hash(current, 10);
      prisma.user.findUnique.mockResolvedValue({ ...mockUser, password: hashed });
      prisma.user.update.mockResolvedValue({});

      const result = await service.changePassword('user-uuid-1', current, 'NewPass@456');
      expect(result.message).toMatch(/password changed/i);
    });

    it('throws BadRequestException on wrong current password', async () => {
      const hashed = await bcrypt.hash('Current@123', 10);
      prisma.user.findUnique.mockResolvedValue({ ...mockUser, password: hashed });

      await expect(service.changePassword('user-uuid-1', 'Wrong@123', 'New@456'))
        .rejects.toThrow(BadRequestException);
    });

    it('throws when new password equals current password', async () => {
      const same = 'Same@Password1';
      const hashed = await bcrypt.hash(same, 10);
      prisma.user.findUnique.mockResolvedValue({ ...mockUser, password: hashed });

      await expect(service.changePassword('user-uuid-1', same, same))
        .rejects.toThrow(BadRequestException);
    });
  });
});
