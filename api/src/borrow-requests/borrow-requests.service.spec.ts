import { jest } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BorrowRequestsService } from './borrow-requests.service';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('BorrowRequestsService', () => {
  let service: BorrowRequestsService;

  const prisma = {
    book: { findUnique: jest.fn<(args: unknown) => Promise<unknown>>() },
    borrowRequest: {
      create: jest.fn<(args: unknown) => Promise<unknown>>(),
      findMany: jest.fn<(args: unknown) => Promise<unknown>>(),
      findUnique: jest.fn<(args: unknown) => Promise<unknown>>(),
      update: jest.fn<(args: unknown) => Promise<unknown>>(),
    },
  };

  const updateData = () =>
    (prisma.borrowRequest.update.mock.calls[0][0] as { data: any }).data;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BorrowRequestsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(BorrowRequestsService);
  });

  describe('create', () => {
    it('rejects a request for a book that does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.create(7, { bookId: 999 })).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.borrowRequest.create).not.toHaveBeenCalled();
    });

    it('saves the request with the book title and author snapshots', async () => {
      prisma.book.findUnique.mockResolvedValue({
        id: 3,
        title: 'Dune',
        author: 'Frank Herbert',
      });
      prisma.borrowRequest.create.mockResolvedValue({ id: 10 });
      await expect(service.create(7, { bookId: 3 })).resolves.toEqual({
        id: 10,
      });
      expect(prisma.book.findUnique).toHaveBeenCalledWith({ where: { id: 3 } });
      expect(prisma.borrowRequest.create).toHaveBeenCalledWith({
        data: {
          userId: 7,
          bookId: 3,
          bookTitle: 'Dune',
          bookAuthor: 'Frank Herbert',
        },
      });
    });
  });

  describe('listing', () => {
    it('lists every request, newest first, for librarians', async () => {
      prisma.borrowRequest.findMany.mockResolvedValue([]);
      await service.findAll();
      expect(prisma.borrowRequest.findMany).toHaveBeenCalledWith({
        orderBy: { requestDate: 'desc' },
      });
    });

    it('lists only the requesting patron’s own requests, newest first', async () => {
      prisma.borrowRequest.findMany.mockResolvedValue([]);
      await service.findMine(7);
      expect(prisma.borrowRequest.findMany).toHaveBeenCalledWith({
        where: { userId: 7 },
        orderBy: { requestDate: 'desc' },
      });
    });
  });

  describe('update: status transitions', () => {
    it('rejects an unknown request id', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(null);
      await expect(
        service.update(404, { status: BorrowStatus.APPROVED }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
    });

    it.each([
      [BorrowStatus.REQUESTED, BorrowStatus.BORROWED],
      [BorrowStatus.REQUESTED, BorrowStatus.RETURNED],
      [BorrowStatus.APPROVED, BorrowStatus.RETURNED],
      [BorrowStatus.BORROWED, BorrowStatus.APPROVED],
      [BorrowStatus.RETURNED, BorrowStatus.APPROVED],
      [BorrowStatus.RETURNED, BorrowStatus.RETURNED],
      [BorrowStatus.CANCELLED, BorrowStatus.REQUESTED],
      [BorrowStatus.OVERDUE, BorrowStatus.BORROWED],
    ])('rejects %s -> %s with a conflict', async (from, to) => {
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: from,
        dueDate: null,
      });
      await expect(service.update(1, { status: to })).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
    });

    it.each([
      [BorrowStatus.REQUESTED, BorrowStatus.APPROVED],
      [BorrowStatus.REQUESTED, BorrowStatus.CANCELLED],
      [BorrowStatus.APPROVED, BorrowStatus.BORROWED],
      [BorrowStatus.APPROVED, BorrowStatus.CANCELLED],
      [BorrowStatus.BORROWED, BorrowStatus.RETURNED],
      [BorrowStatus.BORROWED, BorrowStatus.OVERDUE],
      [BorrowStatus.OVERDUE, BorrowStatus.RETURNED],
    ])('accepts %s -> %s', async (from, to) => {
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: from,
        dueDate: new Date(Date.now() + DAY_MS),
      });
      prisma.borrowRequest.update.mockResolvedValue({ id: 1, status: to });
      await expect(service.update(1, { status: to })).resolves.toEqual({
        id: 1,
        status: to,
      });
      expect(prisma.borrowRequest.update).toHaveBeenCalledTimes(1);
      expect(updateData().status).toBe(to);
    });

    it('sends only the new status for transitions without side effects', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.REQUESTED,
        dueDate: null,
      });
      prisma.borrowRequest.update.mockResolvedValue({ id: 1 });
      await service.update(1, { status: BorrowStatus.APPROVED });
      expect(prisma.borrowRequest.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { status: BorrowStatus.APPROVED },
      });
    });
  });

  describe('update: due date and fine', () => {
    it('sets the due date 14 days ahead when a request is borrowed', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.APPROVED,
        dueDate: null,
      });
      prisma.borrowRequest.update.mockResolvedValue({ id: 1 });
      const before = Date.now();
      await service.update(1, { status: BorrowStatus.BORROWED });
      const after = Date.now();
      const due = (updateData().dueDate as Date).getTime();
      expect(due).toBeGreaterThanOrEqual(before + 14 * DAY_MS);
      expect(due).toBeLessThanOrEqual(after + 14 * DAY_MS);
      expect(updateData().fineAmount).toBeUndefined();
    });

    it('charges 10 per started day late when a request is returned', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.BORROWED,
        dueDate: new Date(Date.now() - 2.5 * DAY_MS),
      });
      prisma.borrowRequest.update.mockResolvedValue({ id: 1 });
      await service.update(1, { status: BorrowStatus.RETURNED });
      expect(updateData().fineAmount).toBe(30);
      expect(updateData().returnDate).toBeInstanceOf(Date);
    });

    it('charges nothing when a request is returned before it is due', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.BORROWED,
        dueDate: new Date(Date.now() + 3 * DAY_MS),
      });
      prisma.borrowRequest.update.mockResolvedValue({ id: 1 });
      await service.update(1, { status: BorrowStatus.RETURNED });
      expect(updateData().fineAmount).toBe(0);
    });

    it('charges nothing when a returned request has no due date', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.OVERDUE,
        dueDate: null,
      });
      prisma.borrowRequest.update.mockResolvedValue({ id: 1 });
      await service.update(1, { status: BorrowStatus.RETURNED });
      expect(updateData().fineAmount).toBe(0);
    });
  });
});
