import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  let service: BookingsService;

  const prisma = {
    space: { findUnique: jest.fn<(args: unknown) => Promise<unknown>>() },
    booking: {
      findFirst: jest.fn<(args: unknown) => Promise<unknown>>(),
      create: jest.fn<(args: unknown) => Promise<unknown>>(),
      findMany: jest.fn<(args: unknown) => Promise<unknown>>(),
    },
  };

  const dto = {
    spaceId: 1,
    date: '2026-12-10',
    startTime: '10:00',
    endTime: '11:00',
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(BookingsService);
  });

  it('rejects a booking whose end time is not after its start time', async () => {
    await expect(
      service.create(7, { ...dto, startTime: '11:00', endTime: '10:00' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(7, { ...dto, startTime: '10:00', endTime: '10:00' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.space.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a booking for a space that does not exist', async () => {
    prisma.space.findUnique.mockResolvedValue(null);
    await expect(service.create(7, dto)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.booking.findFirst).not.toHaveBeenCalled();
  });

  it('rejects an overlapping booking on the same space and date', async () => {
    prisma.space.findUnique.mockResolvedValue({ id: 1 });
    prisma.booking.findFirst.mockResolvedValue({ id: 99 });
    await expect(service.create(7, dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it('checks only CONFIRMED bookings, with strict bounds so back-to-back slots are allowed', async () => {
    prisma.space.findUnique.mockResolvedValue({ id: 1 });
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockResolvedValue({ id: 1 });
    await service.create(7, dto);
    expect(prisma.booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 1,
        date: '2026-12-10',
        status: 'CONFIRMED',
        startTime: { lt: '11:00' },
        endTime: { gt: '10:00' },
      },
    });
  });

  it('saves the booking with the caller as owner when there is no conflict', async () => {
    const saved = { id: 5, ...dto, userId: 7, status: 'CONFIRMED' };
    prisma.space.findUnique.mockResolvedValue({ id: 1 });
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockResolvedValue(saved);
    await expect(service.create(7, dto)).resolves.toEqual(saved);
    expect(prisma.booking.create).toHaveBeenCalledWith({
      data: { ...dto, userId: 7 },
    });
  });

  it('lists bookings ordered by date then start time', async () => {
    prisma.booking.findMany.mockResolvedValue([]);
    await service.findAll();
    expect(prisma.booking.findMany).toHaveBeenCalledWith({
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  });
});
