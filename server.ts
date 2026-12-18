import { spawn } from 'child_process';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import os from 'os';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { createServer as createViteServer } from 'vite';
import {
  type AuthRequest,
  hashPassword,
  hashToken,
  issueTokenPair,
  rateLimit,
  requireAuth,
  requireRoles,
  verifyPassword,
  verifyRefreshToken,
} from './server/auth.ts';
import { getDb, sanitizeUser, saveDb } from './server/db.ts';
import { openApiSpec } from './server/swagger.ts';
import {
  BookingStatus,
  ImageType,
  PaymentStatus,
  UserRole,
} from './server/types.ts';

dotenv.config();

const PORT = 3000;
const UPLOADS_IMAGES_DIR = path.resolve(process.cwd(), 'uploads', 'images');
const UPLOADS_MODELS_DIR = path.resolve(process.cwd(), 'uploads', 'models');
fs.mkdirSync(UPLOADS_IMAGES_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_MODELS_DIR, { recursive: true });

// Configure secure Multer storage for images and 3D models
const imageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_IMAGES_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `car-img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedExt = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExt.includes(ext)) {
      cb(new Error('Only .jpg, .jpeg, .png, and .webp image files are permitted.'));
      return;
    }
    cb(null, true);
  },
});

const modelUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_MODELS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `car-model-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedExt = ['.glb', '.gltf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExt.includes(ext)) {
      cb(new Error('Only .glb and .gltf 3D model files are permitted.'));
      return;
    }
    cb(null, true);
  },
});

function parseDateOnly(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function datesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && endA > startB;
}

function calculatePricing(
  pricePerDay: number,
  pickupDate: string,
  returnDate: string,
  addons: { chauffeur?: boolean; trackInsurance?: boolean; conciergeDelivery?: boolean },
  taxRatePercent: number,
) {
  const start = parseDateOnly(pickupDate);
  const end = parseDateOnly(returnDate);
  if (!start || !end || end <= start) return null;
  const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const baseAmount = Math.round(totalDays * pricePerDay * 100) / 100;
  let addonsAmount = 0;
  if (addons.chauffeur) addonsAmount += totalDays * 250;
  if (addons.trackInsurance) addonsAmount += totalDays * 120;
  if (addons.conciergeDelivery) addonsAmount += 170;
  const taxAmount = Math.round((baseAmount + addonsAmount) * (taxRatePercent / 100) * 100) / 100;
  const totalPrice = Math.round((baseAmount + addonsAmount + taxAmount) * 100) / 100;
  return { totalDays, baseAmount, addonsAmount, taxAmount, totalPrice };
}

function hydrateCar(carId: string) {
  const db = getDb();
  const car = db.cars.find((c) => c.id === carId);
  if (!car) return null;
  const category = db.categories.find((cat) => cat.id === car.categoryId) || null;
  const images = db.carImages.filter((img) => img.carId === car.id).sort((a, b) => a.sortOrder - b.sortOrder);
  const model3d = db.carModels3D.find((m) => m.carId === car.id) || null;
  const reviews = db.reviews.filter((r) => r.carId === car.id);
  const avgRating =
    reviews.length > 0 ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : 5.0;
  return {
    ...car,
    category,
    images,
    exteriorImages: images.filter((i) => i.type === ImageType.EXTERIOR),
    interiorImages: images.filter((i) => i.type === ImageType.INTERIOR),
    model3d,
    reviews,
    avgRating,
    reviewCount: reviews.length,
  };
}

async function startServer() {
  // Initialize DB & seeded GLB files at boot
  getDb();

  const app = express();
  app.set('trust proxy', 1);

  // CORS & Security Headers
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded images & 3D GLB models
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  // Swagger / OpenAPI Documentation
  app.get('/api/docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { customSiteTitle: 'RENTACAR API Docs' }));

  // Public Site Settings & Health
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'RENTACAR API', timestamp: new Date().toISOString() });
  });

  app.get('/api/settings', (_req, res) => {
    const db = getDb();
    res.json(db.settings);
  });

  app.get('/api/reviews', (_req, res) => {
    const db = getDb();
    const list = db.reviews.map((r) => {
      const car = db.cars.find((c) => c.id === r.carId);
      return { ...r, carName: car?.name || 'Flagship Vehicle' };
    });
    res.json(list);
  });

  app.post('/api/contact', rateLimit(10, 60_000), (req, res) => {
    const { name, email, phone, subject, message } = req.body || {};
    if (!name || !email || !message) {
      res.status(400).json({ error: 'Name, email, and message are required.' });
      return;
    }
    const db = getDb();
    const inquiry = {
      id: `inq-${Date.now()}`,
      name: String(name).trim(),
      email: String(email).trim(),
      phone: String(phone || '').trim(),
      subject: String(subject || 'Concierge Inquiry').trim(),
      message: String(message).trim(),
      createdAt: new Date().toISOString(),
    };
    db.contactInquiries.unshift(inquiry);
    saveDb(db);
    res.status(201).json({ message: 'Your concierge inquiry has been received.', inquiry });
  });

  // ---------------- AUTHENTICATION ----------------
  app.post('/api/auth/register', rateLimit(15, 60_000), (req, res) => {
    const { name, email, password, phone, driverLicense } = req.body || {};
    if (!name || !email || !password || String(password).length < 8) {
      res.status(400).json({ error: 'Name, valid email, and password (minimum 8 characters) are required.' });
      return;
    }
    const db = getDb();
    const normalizedEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const user = {
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      email: normalizedEmail,
      name: String(name).trim(),
      phone: String(phone || '').trim(),
      driverLicense: String(driverLicense || '').trim(),
      passwordHash: hashPassword(String(password)),
      role: UserRole.CUSTOMER,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    db.users.push(user);
    const tokens = issueTokenPair(user);
    db.refreshTokens.push({
      id: `rt-${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      tokenHash: hashToken(tokens.refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      revoked: false,
      createdAt: now,
    });
    saveDb(db);

    res.status(201).json({ user: sanitizeUser(user), ...tokens });
  });

  app.post('/api/auth/login', rateLimit(20, 60_000), (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const db = getDb();
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
      return;
    }

    const tokens = issueTokenPair(user);
    db.refreshTokens.push({
      id: `rt-${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      tokenHash: hashToken(tokens.refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      revoked: false,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);

    res.json({ user: sanitizeUser(user), ...tokens });
  });

  app.post('/api/auth/refresh', (req, res) => {
    const { refreshToken } = req.body || {};
    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token is required.' });
      return;
    }
    const payload = verifyRefreshToken(String(refreshToken));
    if (!payload) {
      res.status(401).json({ error: 'Invalid or expired refresh token.' });
      return;
    }
    const db = getDb();
    const tHash = hashToken(String(refreshToken));
    const stored = db.refreshTokens.find((t) => t.tokenHash === tHash && !t.revoked);
    if (!stored) {
      res.status(401).json({ error: 'Refresh token has been revoked.' });
      return;
    }
    const user = db.users.find((u) => u.id === payload.sub && u.isActive);
    if (!user) {
      res.status(401).json({ error: 'User account not found or inactive.' });
      return;
    }

    stored.revoked = true;
    const tokens = issueTokenPair(user);
    db.refreshTokens.push({
      id: `rt-${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      tokenHash: hashToken(tokens.refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      revoked: false,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);

    res.json({ user: sanitizeUser(user), ...tokens });
  });

  app.post('/api/auth/logout', (req, res) => {
    const { refreshToken } = req.body || {};
    if (refreshToken) {
      const db = getDb();
      const tHash = hashToken(String(refreshToken));
      const stored = db.refreshTokens.find((t) => t.tokenHash === tHash);
      if (stored) {
        stored.revoked = true;
        saveDb(db);
      }
    }
    res.json({ message: 'Logged out successfully.' });
  });

  // ---------------- USERS ----------------
  app.get('/api/users/me', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.authUser!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json(sanitizeUser(user));
  });

  app.patch('/api/users/me', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.authUser!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { name, phone, driverLicense, currentPassword, newPassword } = req.body || {};
    if (name !== undefined && String(name).trim()) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (driverLicense !== undefined) user.driverLicense = String(driverLicense).trim();

    if (newPassword) {
      if (!currentPassword || !verifyPassword(String(currentPassword), user.passwordHash)) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
      if (String(newPassword).length < 8) {
        res.status(400).json({ error: 'New password must be at least 8 characters.' });
        return;
      }
      user.passwordHash = hashPassword(String(newPassword));
    }
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json(sanitizeUser(user));
  });

  // ---------------- CATEGORIES ----------------
  app.get('/api/categories', (_req, res) => {
    const db = getDb();
    res.json(db.categories);
  });

  // ---------------- CARS ----------------
  app.get('/api/cars', (req, res) => {
    const db = getDb();
    const {
      search,
      brand,
      categoryId,
      transmission,
      fuelType,
      minPrice,
      maxPrice,
      year,
      available,
      featured,
      sort,
    } = req.query;

    let items = db.cars.filter((c) => c.isActive);

    if (search) {
      const q = String(search).toLowerCase();
      items = items.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.brand.toLowerCase().includes(q) ||
          c.model.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q),
      );
    }
    if (brand && brand !== 'ALL') {
      items = items.filter((c) => c.brand.toLowerCase() === String(brand).toLowerCase());
    }
    if (categoryId && categoryId !== 'ALL') {
      items = items.filter((c) => c.categoryId === String(categoryId));
    }
    if (transmission && transmission !== 'ALL') {
      items = items.filter((c) => c.transmission.toLowerCase() === String(transmission).toLowerCase());
    }
    if (fuelType && fuelType !== 'ALL') {
      items = items.filter((c) => c.fuelType.toLowerCase() === String(fuelType).toLowerCase());
    }
    if (minPrice) {
      items = items.filter((c) => c.pricePerDay >= Number(minPrice));
    }
    if (maxPrice) {
      items = items.filter((c) => c.pricePerDay <= Number(maxPrice));
    }
    if (year && year !== 'ALL') {
      items = items.filter((c) => c.year === Number(year));
    }
    if (available === 'true') {
      items = items.filter((c) => c.isAvailable);
    } else if (available === 'false') {
      items = items.filter((c) => !c.isAvailable);
    }
    if (featured === 'true') {
      items = items.filter((c) => c.isFeatured);
    }

    switch (sort) {
      case 'price_asc':
        items.sort((a, b) => a.pricePerDay - b.pricePerDay);
        break;
      case 'price_desc':
        items.sort((a, b) => b.pricePerDay - a.pricePerDay);
        break;
      case 'newest':
        items.sort((a, b) => b.year - a.year || b.createdAt.localeCompare(a.createdAt));
        break;
      case 'popular':
      default:
        items.sort((a, b) => b.popularityScore - a.popularityScore);
        break;
    }

    res.json(items.map((c) => hydrateCar(c.id)).filter(Boolean));
  });

  app.get('/api/cars/:id', (req, res) => {
    const car = hydrateCar(req.params.id);
    if (!car || !car.isActive) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }
    const db = getDb();
    const similar = db.cars
      .filter((c) => c.isActive && c.id !== car.id && (c.categoryId === car.categoryId || c.brand === car.brand))
      .slice(0, 3)
      .map((c) => hydrateCar(c.id))
      .filter(Boolean);

    res.json({ ...car, similarCars: similar });
  });

  app.post('/api/cars/:id/reviews', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const car = db.cars.find((c) => c.id === req.params.id && c.isActive);
    if (!car) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }
    const { rating, comment } = req.body || {};
    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5 || !comment || String(comment).trim().length < 5) {
      res.status(400).json({ error: 'Please provide a rating (1-5) and a comment.' });
      return;
    }
    const user = db.users.find((u) => u.id === req.authUser!.sub);
    const review = {
      id: `rev-${Date.now()}`,
      carId: car.id,
      userId: req.authUser!.sub,
      authorName: user?.name || req.authUser!.name,
      authorRole: 'Verified Renter',
      rating: numRating,
      comment: String(comment).trim(),
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    saveDb(db);
    res.status(201).json(review);
  });

  // ---------------- BOOKINGS & AVAILABILITY ----------------
  app.get('/api/bookings/check-availability', (req, res) => {
    const { carId, pickupDate, returnDate, chauffeur, trackInsurance, conciergeDelivery } = req.query;
    if (!carId || !pickupDate || !returnDate) {
      res.status(400).json({ error: 'carId, pickupDate, and returnDate are required.' });
      return;
    }
    const db = getDb();
    const car = db.cars.find((c) => c.id === String(carId) && c.isActive);
    if (!car) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }
    const pricing = calculatePricing(
      car.pricePerDay,
      String(pickupDate),
      String(returnDate),
      {
        chauffeur: chauffeur === 'true',
        trackInsurance: trackInsurance === 'true',
        conciergeDelivery: conciergeDelivery === 'true',
      },
      db.settings.taxRatePercent,
    );
    if (!pricing) {
      res.status(400).json({ error: 'Return date must be after pickup date (YYYY-MM-DD).' });
      return;
    }

    const overlapping = db.bookings.filter(
      (b) =>
        b.carId === car.id &&
        (b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.PENDING) &&
        datesOverlap(String(pickupDate), String(returnDate), b.pickupDate, b.returnDate),
    );

    res.json({
      available: car.isAvailable && overlapping.length === 0,
      conflictCount: overlapping.length,
      carUnavailableFlag: !car.isAvailable,
      pricing,
    });
  });

  app.get('/api/bookings', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const list = db.bookings
      .filter((b) => b.userId === req.authUser!.sub)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((b) => ({
        ...b,
        car: hydrateCar(b.carId),
        payment: db.payments.find((p) => p.bookingId === b.id) || null,
      }));
    res.json(list);
  });

  app.post('/api/bookings', requireAuth, (req: AuthRequest, res) => {
    const {
      carId,
      pickupDate,
      returnDate,
      pickupLocation,
      customerName,
      customerEmail,
      customerPhone,
      addons = {},
      paymentMethod = 'CARD',
      cardLast4 = '4242',
      notes = '',
    } = req.body || {};

    if (!carId || !pickupDate || !returnDate || !pickupLocation || !customerName || !customerEmail || !customerPhone) {
      res.status(400).json({ error: 'All booking and contact fields are required.' });
      return;
    }

    const db = getDb();
    const car = db.cars.find((c) => c.id === String(carId) && c.isActive);
    if (!car) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }
    if (!car.isAvailable) {
      res.status(409).json({ error: 'This vehicle is currently marked unavailable for reservation.' });
      return;
    }

    const pricing = calculatePricing(
      car.pricePerDay,
      String(pickupDate),
      String(returnDate),
      addons,
      db.settings.taxRatePercent,
    );
    if (!pricing) {
      res.status(400).json({ error: 'Invalid date range. Return date must be after pickup date.' });
      return;
    }

    const conflict = db.bookings.find(
      (b) =>
        b.carId === car.id &&
        (b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.PENDING) &&
        datesOverlap(String(pickupDate), String(returnDate), b.pickupDate, b.returnDate),
    );
    if (conflict) {
      res.status(409).json({
        error: `This vehicle is already reserved between ${conflict.pickupDate} and ${conflict.returnDate}. Please choose different dates.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const bookingId = `bkg-${crypto.randomBytes(4).toString('hex')}`;
    const referenceCode = `RNT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const booking = {
      id: bookingId,
      referenceCode,
      userId: req.authUser!.sub,
      carId: car.id,
      pickupDate: String(pickupDate),
      returnDate: String(returnDate),
      pickupLocation: String(pickupLocation).trim(),
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail).trim(),
      customerPhone: String(customerPhone).trim(),
      addons: {
        chauffeur: Boolean(addons.chauffeur),
        trackInsurance: Boolean(addons.trackInsurance),
        conciergeDelivery: Boolean(addons.conciergeDelivery),
      },
      ...pricing,
      status: BookingStatus.PENDING,
      notes: String(notes).trim(),
      createdAt: now,
      updatedAt: now,
    };

    const payment = {
      id: `pay-${crypto.randomBytes(4).toString('hex')}`,
      bookingId,
      userId: req.authUser!.sub,
      amount: pricing.totalPrice,
      currency: db.settings.currency,
      method: paymentMethod,
      last4: String(cardLast4 || '4242').slice(-4),
      status: paymentMethod === 'CONCIERGE_INVOICE' ? PaymentStatus.PENDING : PaymentStatus.PAID,
      transactionRef: `TXN-${Date.now().toString().slice(-6)}`,
      createdAt: now,
    };

    car.popularityScore += 2;
    db.bookings.unshift(booking);
    db.payments.unshift(payment);
    saveDb(db);

    res.status(201).json({ ...booking, car: hydrateCar(car.id), payment });
  });

  app.get('/api/bookings/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const isAdmin = req.authUser!.role === UserRole.ADMIN || req.authUser!.role === UserRole.SUPER_ADMIN;
    if (!isAdmin && booking.userId !== req.authUser!.sub) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    res.json({
      ...booking,
      car: hydrateCar(booking.carId),
      payment: db.payments.find((p) => p.bookingId === booking.id) || null,
    });
  });

  app.patch('/api/bookings/:id/cancel', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const isAdmin = req.authUser!.role === UserRole.ADMIN || req.authUser!.role === UserRole.SUPER_ADMIN;
    if (!isAdmin && booking.userId !== req.authUser!.sub) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    if (booking.status === BookingStatus.COMPLETED) {
      res.status(400).json({ error: 'Completed reservations cannot be cancelled.' });
      return;
    }
    booking.status = BookingStatus.CANCELLED;
    booking.updatedAt = new Date().toISOString();
    const payment = db.payments.find((p) => p.bookingId === booking.id);
    if (payment && payment.status === PaymentStatus.PAID) {
      payment.status = PaymentStatus.REFUNDED;
    }
    saveDb(db);
    res.json(booking);
  });

  // ---------------- PAYMENTS ----------------
  app.get('/api/payments', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const isAdmin = req.authUser!.role === UserRole.ADMIN || req.authUser!.role === UserRole.SUPER_ADMIN;
    const list = isAdmin ? db.payments : db.payments.filter((p) => p.userId === req.authUser!.sub);
    res.json(list);
  });

  // ---------------- UPLOADS (ADMIN) ----------------
  app.post(
    '/api/uploads/image',
    requireAuth,
    requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN),
    imageUpload.single('file'),
    (req, res) => {
      if (!req.file) {
        res.status(400).json({ error: 'Image file is required.' });
        return;
      }
      res.status(201).json({
        url: `/uploads/images/${req.file.filename}`,
        filename: req.file.filename,
        size: req.file.size,
      });
    },
  );

  app.post(
    '/api/uploads/model3d',
    requireAuth,
    requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN),
    modelUpload.single('file'),
    (req, res) => {
      if (!req.file) {
        res.status(400).json({ error: '3D model file (.glb or .gltf) is required.' });
        return;
      }
      const ext = path.extname(req.file.filename).toLowerCase();
      res.status(201).json({
        url: `/uploads/models/${req.file.filename}`,
        filename: req.file.filename,
        format: ext === '.gltf' ? 'GLTF' : 'GLB',
        size: req.file.size,
      });
    },
  );

  // ---------------- ADMIN: CARS ----------------
  app.get('/api/admin/cars', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (_req, res) => {
    const db = getDb();
    res.json(db.cars.map((c) => hydrateCar(c.id)).filter(Boolean));
  });

  app.post('/api/admin/cars', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (req, res) => {
    const {
      name,
      brand,
      model,
      year,
      pricePerDay,
      categoryId,
      transmission,
      fuelType,
      engine,
      horsepower,
      topSpeedKmh,
      acceleration0to100,
      seats,
      color,
      description,
      isAvailable = true,
      isActive = true,
      isFeatured = false,
      mainImageUrl,
      exteriorImages = [],
      interiorImages = [],
      exteriorModelUrl = null,
      interiorModelUrl = null,
      modelFormat = 'GLB',
      modelFileSizeBytes = 0,
    } = req.body || {};

    if (!name || !brand || !model || !year || !pricePerDay || !categoryId || !mainImageUrl) {
      res.status(400).json({ error: 'Name, brand, model, year, pricePerDay, categoryId, and mainImageUrl are required.' });
      return;
    }

    const db = getDb();
    const now = new Date().toISOString();
    const carId = `car-${crypto.randomBytes(4).toString('hex')}`;

    const newCar = {
      id: carId,
      name: String(name).trim(),
      brand: String(brand).trim(),
      model: String(model).trim(),
      year: Number(year),
      pricePerDay: Number(pricePerDay),
      categoryId: String(categoryId),
      transmission: transmission || 'Automatic',
      fuelType: fuelType || 'Petrol',
      engine: String(engine || 'Twin-Turbo V8').trim(),
      horsepower: Number(horsepower || 550),
      topSpeedKmh: Number(topSpeedKmh || 305),
      acceleration0to100: String(acceleration0to100 || '3.6 s').trim(),
      seats: Number(seats || 2),
      color: String(color || 'Obsidian Black').trim(),
      description: String(description || '').trim(),
      isAvailable: Boolean(isAvailable),
      isActive: Boolean(isActive),
      isFeatured: Boolean(isFeatured),
      popularityScore: 80,
      mainImageUrl: String(mainImageUrl),
      createdAt: now,
      updatedAt: now,
    };

    db.cars.unshift(newCar);

    (Array.isArray(exteriorImages) ? exteriorImages : []).forEach((url: string, idx: number) => {
      if (url) {
        db.carImages.push({
          id: `img-${crypto.randomBytes(4).toString('hex')}`,
          carId,
          url,
          type: ImageType.EXTERIOR,
          caption: `${newCar.name} exterior view ${idx + 1}`,
          sortOrder: idx + 1,
        });
      }
    });

    (Array.isArray(interiorImages) ? interiorImages : []).forEach((url: string, idx: number) => {
      if (url) {
        db.carImages.push({
          id: `img-${crypto.randomBytes(4).toString('hex')}`,
          carId,
          url,
          type: ImageType.INTERIOR,
          caption: `${newCar.name} interior view ${idx + 1}`,
          sortOrder: idx + 1,
        });
      }
    });

    if (exteriorModelUrl || interiorModelUrl) {
      db.carModels3D.push({
        id: `m3d-${crypto.randomBytes(4).toString('hex')}`,
        carId,
        exteriorModelUrl: exteriorModelUrl || null,
        interiorModelUrl: interiorModelUrl || null,
        format: modelFormat === 'GLTF' ? 'GLTF' : 'GLB',
        fileSizeBytes: Number(modelFileSizeBytes || 0),
        uploadedAt: now,
      });
    }

    saveDb(db);
    res.status(201).json(hydrateCar(carId));
  });

  app.patch('/api/admin/cars/:id', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (req, res) => {
    const db = getDb();
    const car = db.cars.find((c) => c.id === req.params.id);
    if (!car) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }

    const body = req.body || {};
    const updatableFields = [
      'name',
      'brand',
      'model',
      'year',
      'pricePerDay',
      'categoryId',
      'transmission',
      'fuelType',
      'engine',
      'horsepower',
      'topSpeedKmh',
      'acceleration0to100',
      'seats',
      'color',
      'description',
      'isAvailable',
      'isActive',
      'isFeatured',
      'mainImageUrl',
    ] as const;

    updatableFields.forEach((field) => {
      if (body[field] !== undefined) {
        (car as unknown as Record<string, unknown>)[field] = body[field];
      }
    });

    if (Array.isArray(body.exteriorImages) || Array.isArray(body.interiorImages)) {
      db.carImages = db.carImages.filter((img) => {
        if (img.carId !== car.id) return true;
        if (Array.isArray(body.exteriorImages) && img.type === ImageType.EXTERIOR) return false;
        if (Array.isArray(body.interiorImages) && img.type === ImageType.INTERIOR) return false;
        return true;
      });
      if (Array.isArray(body.exteriorImages)) {
        body.exteriorImages.forEach((url: string, idx: number) => {
          if (url) {
            db.carImages.push({
              id: `img-${crypto.randomBytes(4).toString('hex')}`,
              carId: car.id,
              url,
              type: ImageType.EXTERIOR,
              caption: `${car.name} exterior view ${idx + 1}`,
              sortOrder: idx + 1,
            });
          }
        });
      }
      if (Array.isArray(body.interiorImages)) {
        body.interiorImages.forEach((url: string, idx: number) => {
          if (url) {
            db.carImages.push({
              id: `img-${crypto.randomBytes(4).toString('hex')}`,
              carId: car.id,
              url,
              type: ImageType.INTERIOR,
              caption: `${car.name} interior view ${idx + 1}`,
              sortOrder: idx + 1,
            });
          }
        });
      }
    }

    if (body.exteriorModelUrl !== undefined || body.interiorModelUrl !== undefined) {
      const existingModel = db.carModels3D.find((m) => m.carId === car.id);
      const nextExt = body.exteriorModelUrl !== undefined ? body.exteriorModelUrl : existingModel?.exteriorModelUrl || null;
      const nextInt = body.interiorModelUrl !== undefined ? body.interiorModelUrl : existingModel?.interiorModelUrl || null;
      if (!nextExt && !nextInt) {
        db.carModels3D = db.carModels3D.filter((m) => m.carId !== car.id);
      } else if (existingModel) {
        existingModel.exteriorModelUrl = nextExt;
        existingModel.interiorModelUrl = nextInt;
        existingModel.uploadedAt = new Date().toISOString();
        if (body.modelFileSizeBytes) existingModel.fileSizeBytes = Number(body.modelFileSizeBytes);
      } else {
        db.carModels3D.push({
          id: `m3d-${crypto.randomBytes(4).toString('hex')}`,
          carId: car.id,
          exteriorModelUrl: nextExt,
          interiorModelUrl: nextInt,
          format: body.modelFormat === 'GLTF' ? 'GLTF' : 'GLB',
          fileSizeBytes: Number(body.modelFileSizeBytes || 0),
          uploadedAt: new Date().toISOString(),
        });
      }
    }

    car.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json(hydrateCar(car.id));
  });

  app.delete('/api/admin/cars/:id', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (req, res) => {
    const db = getDb();
    const exists = db.cars.some((c) => c.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }
    db.cars = db.cars.filter((c) => c.id !== req.params.id);
    db.carImages = db.carImages.filter((i) => i.carId !== req.params.id);
    db.carModels3D = db.carModels3D.filter((m) => m.carId !== req.params.id);
    saveDb(db);
    res.json({ message: 'Vehicle deleted successfully.' });
  });

  // ---------------- ADMIN: BOOKINGS ----------------
  app.get('/api/admin/bookings', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (_req, res) => {
    const db = getDb();
    const list = db.bookings
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((b) => {
        const customer = db.users.find((u) => u.id === b.userId);
        return {
          ...b,
          car: hydrateCar(b.carId),
          customer: customer ? sanitizeUser(customer) : null,
          payment: db.payments.find((p) => p.bookingId === b.id) || null,
        };
      });
    res.json(list);
  });

  app.patch(
    '/api/admin/bookings/:id/status',
    requireAuth,
    requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN),
    (req, res) => {
      const { status } = req.body || {};
      if (!Object.values(BookingStatus).includes(status)) {
        res.status(400).json({ error: 'Invalid booking status.' });
        return;
      }
      const db = getDb();
      const booking = db.bookings.find((b) => b.id === req.params.id);
      if (!booking) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }
      booking.status = status;
      booking.updatedAt = new Date().toISOString();

      const payment = db.payments.find((p) => p.bookingId === booking.id);
      if (payment) {
        if (status === BookingStatus.CONFIRMED || status === BookingStatus.COMPLETED) {
          payment.status = PaymentStatus.PAID;
        } else if (status === BookingStatus.REJECTED || status === BookingStatus.CANCELLED) {
          if (payment.status === PaymentStatus.PAID) payment.status = PaymentStatus.REFUNDED;
        }
      }
      saveDb(db);
      res.json(booking);
    },
  );

  // ---------------- ADMIN: USERS ----------------
  app.get('/api/admin/users', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (_req, res) => {
    const db = getDb();
    const list = db.users.map((u) => {
      const userBookings = db.bookings.filter((b) => b.userId === u.id);
      const totalSpent = userBookings
        .filter((b) => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.COMPLETED)
        .reduce((s, b) => s + b.totalPrice, 0);
      return {
        ...sanitizeUser(u),
        bookingCount: userBookings.length,
        totalSpent: Math.round(totalSpent * 100) / 100,
        bookings: userBookings.map((b) => ({
          ...b,
          carName: db.cars.find((c) => c.id === b.carId)?.name || 'Vehicle',
        })),
      };
    });
    res.json(list);
  });

  app.patch('/api/admin/users/:id', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (req: AuthRequest, res) => {
    const db = getDb();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { isActive, role } = req.body || {};
    if (isActive !== undefined) {
      if (target.id === req.authUser!.sub && !isActive) {
        res.status(400).json({ error: 'You cannot suspend your own active admin session.' });
        return;
      }
      target.isActive = Boolean(isActive);
    }
    if (role !== undefined) {
      if (req.authUser!.role !== UserRole.SUPER_ADMIN) {
        res.status(403).json({ error: 'Only SUPER_ADMIN can modify user roles.' });
        return;
      }
      if (!Object.values(UserRole).includes(role)) {
        res.status(400).json({ error: 'Invalid user role.' });
        return;
      }
      target.role = role;
    }
    target.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json(sanitizeUser(target));
  });

  // ---------------- ADMIN: SETTINGS & ANALYTICS ----------------
  app.put('/api/admin/settings', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (req, res) => {
    const db = getDb();
    const body = req.body || {};
    db.settings = {
      ...db.settings,
      siteName: body.siteName !== undefined ? String(body.siteName).trim() : db.settings.siteName,
      heroHeadline: body.heroHeadline !== undefined ? String(body.heroHeadline).trim() : db.settings.heroHeadline,
      heroSubtitle: body.heroSubtitle !== undefined ? String(body.heroSubtitle).trim() : db.settings.heroSubtitle,
      contactEmail: body.contactEmail !== undefined ? String(body.contactEmail).trim() : db.settings.contactEmail,
      contactPhone: body.contactPhone !== undefined ? String(body.contactPhone).trim() : db.settings.contactPhone,
      headquartersAddress:
        body.headquartersAddress !== undefined ? String(body.headquartersAddress).trim() : db.settings.headquartersAddress,
      taxRatePercent: body.taxRatePercent !== undefined ? Number(body.taxRatePercent) : db.settings.taxRatePercent,
      currency: body.currency !== undefined ? String(body.currency).trim() : db.settings.currency,
      maintenanceBanner: body.maintenanceBanner !== undefined ? String(body.maintenanceBanner).trim() : db.settings.maintenanceBanner,
      updatedAt: new Date().toISOString(),
    };
    saveDb(db);
    res.json(db.settings);
  });

  app.get('/api/analytics/overview', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (_req, res) => {
    const db = getDb();
    const totalCars = db.cars.length;
    const availableCars = db.cars.filter((c) => c.isActive && c.isAvailable).length;
    const reservedCarIds = new Set(
      db.bookings
        .filter((b) => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.PENDING)
        .map((b) => b.carId),
    );
    const reservedCars = reservedCarIds.size;
    const totalBookings = db.bookings.length;
    const totalUsers = db.users.length;

    const realizedRevenue = db.bookings
      .filter((b) => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.COMPLETED)
      .reduce((sum, b) => sum + b.totalPrice, 0);

    const pendingRevenue = db.bookings
      .filter((b) => b.status === BookingStatus.PENDING)
      .reduce((sum, b) => sum + b.totalPrice, 0);

    const statusBreakdown = Object.values(BookingStatus).map((status) => ({
      status,
      count: db.bookings.filter((b) => b.status === status).length,
    }));

    const categoryBreakdown = db.categories.map((cat) => {
      const catCarIds = new Set(db.cars.filter((c) => c.categoryId === cat.id).map((c) => c.id));
      const catBookings = db.bookings.filter((b) => catCarIds.has(b.carId));
      const revenue = catBookings
        .filter((b) => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.COMPLETED)
        .reduce((s, b) => s + b.totalPrice, 0);
      return {
        category: cat.name,
        carsCount: catCarIds.size,
        bookingsCount: catBookings.length,
        revenue: Math.round(revenue * 100) / 100,
      };
    });

    const topVehicles = db.cars
      .map((car) => {
        const carBookings = db.bookings.filter((b) => b.carId === car.id);
        const revenue = carBookings
          .filter((b) => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.COMPLETED)
          .reduce((s, b) => s + b.totalPrice, 0);
        return {
          id: car.id,
          name: car.name,
          brand: car.brand,
          pricePerDay: car.pricePerDay,
          bookingsCount: carBookings.length,
          revenue: Math.round(revenue * 100) / 100,
          has3dModel: db.carModels3D.some((m) => m.carId === car.id && (m.exteriorModelUrl || m.interiorModelUrl)),
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.bookingsCount - a.bookingsCount);

    const monthlyRevenue = [
      { month: 'Jul', revenue: 12400, bookings: 4 },
      { month: 'Aug', revenue: 18900, bookings: 6 },
      { month: 'Sep', revenue: 15200, bookings: 5 },
      { month: 'Oct', revenue: 21800, bookings: 7 },
      { month: 'Nov', revenue: 24500, bookings: 8 },
      { month: 'Dec', revenue: Math.round((realizedRevenue + pendingRevenue) * 100) / 100, bookings: totalBookings },
    ];

    res.json({
      kpis: {
        totalCars,
        availableCars,
        reservedCars,
        totalBookings,
        totalUsers,
        realizedRevenue: Math.round(realizedRevenue * 100) / 100,
        pendingRevenue: Math.round(pendingRevenue * 100) / 100,
        models3dCount: db.carModels3D.length,
      },
      statusBreakdown,
      categoryBreakdown,
      topVehicles,
      monthlyRevenue,
    });
  });

  app.get('/api/admin/export-project', requireAuth, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), (_req, res) => {
    const tmpZip = path.join(os.tmpdir(), `rentacar-export-${crypto.randomUUID()}.zip`);
    const pyScript = [
      'import os, sys, zipfile',
      'root, out_zip = sys.argv[1], sys.argv[2]',
      'skip_dirs = {"node_modules", "dist", ".git", "data"}',
      'skip_files = {".env"}',
      'with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as zf:',
      '    for dirpath, dirnames, filenames in os.walk(root):',
      '        dirnames[:] = [d for d in dirnames if d not in skip_dirs]',
      '        for fn in filenames:',
      '            if fn in skip_files:',
      '                continue',
      '            full = os.path.join(dirpath, fn)',
      '            rel = os.path.relpath(full, root)',
      '            zf.write(full, os.path.join("rentacar-project", rel))',
    ].join('\n');

    const py = spawn('python3', ['-c', pyScript, process.cwd(), tmpZip]);
    let stderr = '';
    py.stderr.on('data', (d) => {
      stderr += String(d);
    });
    py.on('error', (err) => {
      console.error('zip export spawn error:', err);
      if (fs.existsSync(tmpZip)) fs.unlink(tmpZip, () => {});
      if (!res.headersSent) res.status(500).json({ error: 'Failed to create ZIP archive.' });
    });
    py.on('close', (code) => {
      if (code !== 0 || !fs.existsSync(tmpZip)) {
        console.error('zip export failed:', code, stderr);
        if (fs.existsSync(tmpZip)) fs.unlink(tmpZip, () => {});
        if (!res.headersSent) res.status(500).json({ error: 'Failed to create ZIP archive.' });
        return;
      }
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="rentacar-fullstack-project.zip"');
      const stream = fs.createReadStream(tmpZip);
      const cleanup = () => {
        if (fs.existsSync(tmpZip)) fs.unlink(tmpZip, () => {});
      };
      stream.on('close', cleanup);
      stream.on('error', (err) => {
        console.error('zip stream error:', err);
        cleanup();
      });
      stream.pipe(res);
    });
  });

  // API 404 fallback
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Error handler (including Multer upload validation errors)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(400).json({ error: message });
  });

  // Mount Vite middleware in dev or serve static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RENTACAR server running on http://0.0.0.0:${PORT}`);
    console.log(`Swagger API Docs available at http://0.0.0.0:${PORT}/api/docs`);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught server exception:', err);
});

startServer().catch((err) => {
  console.error('Failed to start RENTACAR server:', err);
  process.exit(1);
});
