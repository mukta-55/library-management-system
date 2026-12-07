import { jest } from '@jest/globals';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtStrategy } from './../src/auth/jwt.strategy';
import { BookingsController } from './../src/bookings/bookings.controller';
import { BookingsService } from './../src/bookings/bookings.service';
import { BooksController } from './../src/books/books.controller';
import { BooksService } from './../src/books/books.service';
import { BorrowRequestsController } from './../src/borrow-requests/borrow-requests.controller';
import { BorrowRequestsService } from './../src/borrow-requests/borrow-requests.service';
import { GenresController } from './../src/genres/genres.controller';
import { GenresService } from './../src/genres/genres.service';
import { PrismaService } from './../src/prisma/prisma.service';

type Method = 'get' | 'post' | 'patch' | 'delete';
type Route = [Method, string];

const fn = () => jest.fn<(args?: unknown) => Promise<unknown>>();

const prisma = {
  book: {
    findMany: fn(),
    findUnique: fn(),
    create: fn(),
    update: fn(),
    delete: fn(),
  },
  genre: {
    findMany: fn(),
    findUnique: fn(),
    create: fn(),
    update: fn(),
    delete: fn(),
  },
  borrowRequest: {
    create: fn(),
    findMany: fn(),
    findUnique: fn(),
    update: fn(),
  },
  booking: { findFirst: fn(), findMany: fn(), create: fn() },
  space: { findUnique: fn() },
};

const librarianRoutes: Route[] = [
  ['get', '/admin/borrow-requests'],
  ['patch', '/admin/borrow-requests/1'],
  ['get', '/admin/bookings'],
  ['post', '/books'],
  ['patch', '/books/1'],
  ['delete', '/books/1'],
  ['post', '/genres'],
  ['patch', '/genres/1'],
  ['delete', '/genres/1'],
];

const loggedInRoutes: Route[] = [
  ['post', '/bookings'],
  ['post', '/borrow-requests'],
  ['get', '/borrow-requests/mine'],
];

describe('Role checks and booking conflicts (HTTP)', () => {
  let app: INestApplication;
  let patronToken: string;
  let librarianToken: string;

  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    // JwtStrategy reads the secret when it is created, so set it first.
    process.env.JWT_SECRET = 'e2e-test-secret';
    const moduleRef = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({ secret: 'e2e-test-secret' }),
      ],
      controllers: [
        BooksController,
        GenresController,
        BorrowRequestsController,
        BookingsController,
      ],
      providers: [
        BooksService,
        GenresService,
        BorrowRequestsService,
        BookingsService,
        JwtStrategy,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    const jwt = moduleRef.get(JwtService);
    patronToken = jwt.sign({ sub: 5, role: 'PATRON' });
    librarianToken = jwt.sign({ sub: 1, role: 'LIBRARIAN' });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('without a token', () => {
    it.each([...librarianRoutes, ...loggedInRoutes])(
      '%s %s returns 401',
      async (method, path) => {
        await http()[method](path).expect(401);
      },
    );
  });

  describe('with a patron token on librarian-only routes', () => {
    it.each(librarianRoutes)('%s %s returns 403', async (method, path) => {
      await http()
        [method](path)
        .set('Authorization', `Bearer ${patronToken}`)
        .expect(403);
    });

    it('stops the request before it reaches the services', async () => {
      await http()
        .post('/books')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({ title: 'Test Book' })
        .expect(403);
      await http()
        .delete('/genres/1')
        .set('Authorization', `Bearer ${patronToken}`)
        .expect(403);
      await http()
        .patch('/admin/borrow-requests/1')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({ status: 'APPROVED' })
        .expect(403);
      expect(prisma.book.create).not.toHaveBeenCalled();
      expect(prisma.genre.findUnique).not.toHaveBeenCalled();
      expect(prisma.genre.delete).not.toHaveBeenCalled();
      expect(prisma.borrowRequest.findUnique).not.toHaveBeenCalled();
      expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
    });
  });

  describe('with a librarian token', () => {
    const auth = () => ({ Authorization: `Bearer ${librarianToken}` });

    it('lists all bookings', async () => {
      prisma.booking.findMany.mockResolvedValue([]);
      await http().get('/admin/bookings').set(auth()).expect(200, []);
    });

    it('lists all borrow requests', async () => {
      prisma.borrowRequest.findMany.mockResolvedValue([]);
      await http().get('/admin/borrow-requests').set(auth()).expect(200, []);
    });

    it('approves a requested borrow request', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: 'REQUESTED',
        dueDate: null,
      });
      prisma.borrowRequest.update.mockResolvedValue({
        id: 1,
        status: 'APPROVED',
      });
      const res = await http()
        .patch('/admin/borrow-requests/1')
        .set(auth())
        .send({ status: 'APPROVED' })
        .expect(200);
      expect(res.body.status).toBe('APPROVED');
    });

    it('answers 409 for an invalid status change', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: 'REQUESTED',
        dueDate: null,
      });
      await http()
        .patch('/admin/borrow-requests/1')
        .set(auth())
        .send({ status: 'RETURNED' })
        .expect(409);
      expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
    });

    it('answers 400 for a status that does not exist', async () => {
      await http()
        .patch('/admin/borrow-requests/1')
        .set(auth())
        .send({ status: 'LOST' })
        .expect(400);
    });

    it('creates a book', async () => {
      const book = {
        title: 'Test Book',
        author: 'Test Author',
        isbn: '9780000000999',
        totalCopies: 3,
        genreId: 1,
      };
      prisma.book.create.mockResolvedValue({ id: 21, ...book });
      await http().post('/books').set(auth()).send(book).expect(201);
      expect(prisma.book.create).toHaveBeenCalledWith({ data: book });
    });
  });

  describe('public routes', () => {
    it('lists genres without a token', async () => {
      prisma.genre.findMany.mockResolvedValue([]);
      await http().get('/genres').expect(200, []);
    });

    it('lists books without a token', async () => {
      prisma.book.findMany.mockResolvedValue([]);
      await http().get('/books').expect(200, []);
    });
  });

  describe('patron borrow requests', () => {
    const auth = () => ({ Authorization: `Bearer ${patronToken}` });

    it('returns only the caller’s own requests', async () => {
      prisma.borrowRequest.findMany.mockResolvedValue([]);
      await http().get('/borrow-requests/mine').set(auth()).expect(200, []);
      expect(prisma.borrowRequest.findMany).toHaveBeenCalledWith({
        where: { userId: 5 },
        orderBy: { requestDate: 'desc' },
      });
    });

    it('creates a request for an existing book', async () => {
      prisma.book.findUnique.mockResolvedValue({
        id: 1,
        title: 'Dune',
        author: 'Frank Herbert',
      });
      prisma.borrowRequest.create.mockResolvedValue({ id: 3 });
      await http()
        .post('/borrow-requests')
        .set(auth())
        .send({ bookId: 1 })
        .expect(201);
      expect(prisma.borrowRequest.create).toHaveBeenCalledWith({
        data: {
          userId: 5,
          bookId: 1,
          bookTitle: 'Dune',
          bookAuthor: 'Frank Herbert',
        },
      });
    });

    it('answers 404 for a book that does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await http()
        .post('/borrow-requests')
        .set(auth())
        .send({ bookId: 999 })
        .expect(404);
    });

    it('answers 400 when the book id is not a number', async () => {
      await http()
        .post('/borrow-requests')
        .set(auth())
        .send({ bookId: 'abc' })
        .expect(400);
    });
  });

  describe('space bookings', () => {
    const auth = () => ({ Authorization: `Bearer ${patronToken}` });
    const booking = {
      spaceId: 1,
      date: '2026-12-10',
      startTime: '10:00',
      endTime: '11:00',
    };

    it('answers 409 when the slot overlaps a confirmed booking', async () => {
      prisma.space.findUnique.mockResolvedValue({ id: 1 });
      prisma.booking.findFirst.mockResolvedValue({ id: 9 });
      await http().post('/bookings').set(auth()).send(booking).expect(409);
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });

    it('creates the booking when the slot is free', async () => {
      prisma.space.findUnique.mockResolvedValue({ id: 1 });
      prisma.booking.findFirst.mockResolvedValue(null);
      prisma.booking.create.mockResolvedValue({ id: 4, ...booking });
      await http().post('/bookings').set(auth()).send(booking).expect(201);
      expect(prisma.booking.create).toHaveBeenCalledWith({
        data: { ...booking, userId: 5 },
      });
    });

    it('answers 400 when the end time is not after the start time', async () => {
      await http()
        .post('/bookings')
        .set(auth())
        .send({ ...booking, startTime: '11:00', endTime: '10:00' })
        .expect(400);
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });

    it('answers 400 for a malformed date', async () => {
      await http()
        .post('/bookings')
        .set(auth())
        .send({ ...booking, date: '10/12/2026' })
        .expect(400);
    });

    it('answers 400 when the space id is not a number', async () => {
      await http()
        .post('/bookings')
        .set(auth())
        .send({ ...booking, spaceId: '1' })
        .expect(400);
    });

    it('answers 404 for a space that does not exist', async () => {
      prisma.space.findUnique.mockResolvedValue(null);
      await http().post('/bookings').set(auth()).send(booking).expect(404);
    });
  });
});
