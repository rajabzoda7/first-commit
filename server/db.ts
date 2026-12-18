import fs from 'fs';
import path from 'path';
import { hashPassword } from './auth.ts';
import { ensureSeededGlbModels } from './glb-generator.ts';
import {
  BookingStatus,
  type DatabaseSchema,
  ImageType,
  PaymentStatus,
  UserRole,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'rentacar-db.json');
const MODELS_DIR = path.resolve(process.cwd(), 'uploads', 'models');

function createInitialSeedData(modelSizes: Record<string, number>): DatabaseSchema {
  const now = new Date().toISOString();

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'RentacarAdmin!2026';
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@rentacar.com';
  const adminName = process.env.SEED_ADMIN_NAME || 'Abdullo Rajabzoda';

  const users = [
    {
      id: 'usr-super-admin',
      email: adminEmail,
      name: adminName,
      phone: '+992 50 20 10 818',
      driverLicense: 'EXEC-SUPER-001',
      passwordHash: hashPassword(adminPassword),
      role: UserRole.SUPER_ADMIN,
      isActive: true,
      createdAt: '2026-01-10T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'usr-admin-ops',
      email: 'fleet@rentacar.com',
      name: 'Elena Vance',
      phone: '+992 50 20 10 818',
      driverLicense: 'FLEET-ADM-002',
      passwordHash: hashPassword(adminPassword),
      role: UserRole.ADMIN,
      isActive: true,
      createdAt: '2026-02-04T11:30:00.000Z',
      updatedAt: now,
    },
    {
      id: 'usr-cust-01',
      email: 'alex.mercer@example.com',
      name: 'Alexander Mercer',
      phone: '+992 50 20 10 818',
      driverLicense: 'CA-DL-9948210',
      passwordHash: hashPassword('DriveLuxury2026!'),
      role: UserRole.CUSTOMER,
      isActive: true,
      createdAt: '2026-03-14T15:20:00.000Z',
      updatedAt: now,
    },
    {
      id: 'usr-cust-02',
      email: 'sophia.laurent@example.com',
      name: 'Sophia Laurent',
      phone: '+992 50 20 10 818',
      driverLicense: 'CH-ZH-441029',
      passwordHash: hashPassword('DriveLuxury2026!'),
      role: UserRole.CUSTOMER,
      isActive: true,
      createdAt: '2026-04-02T10:15:00.000Z',
      updatedAt: now,
    },
  ];

  const categories = [
    { id: 'cat-supercar', name: 'Supercar', slug: 'supercar', description: 'Track-bred exotic flagship coupes.', createdAt: now },
    { id: 'cat-gt', name: 'Grand Tourer', slug: 'grand-tourer', description: 'Long-distance V8 and V12 continental tourers.', createdAt: now },
    { id: 'cat-electric', name: 'Electric GT', slug: 'electric-gt', description: 'Zero-emission high-output performance sedans.', createdAt: now },
    { id: 'cat-suv', name: 'Performance SUV', slug: 'performance-suv', description: 'Commanding flagship SUVs for alpine and urban travel.', createdAt: now },
    { id: 'cat-sedan', name: 'Executive Sedan', slug: 'executive-sedan', description: 'Chauffeur-grade luxury saloons.', createdAt: now },
  ];

  const cars = [
    {
      id: 'car-dbs-770',
      name: 'Aston Martin DBS 770 Ultimate',
      brand: 'Aston Martin',
      model: 'DBS 770 Ultimate',
      year: 2026,
      pricePerDay: 1450,
      categoryId: 'cat-supercar',
      transmission: 'Automatic' as const,
      fuelType: 'Petrol' as const,
      engine: '5.2L Twin-Turbo V12',
      horsepower: 759,
      topSpeedKmh: 340,
      acceleration0to100: '3.2 s',
      seats: 2,
      color: 'Satin Obsidian Black',
      description:
        'A limited-series twin-turbocharged V12 flagship finished in Satin Obsidian Black with exposed carbon fiber aero splitters and ceramic braking hardware.',
      isAvailable: true,
      isActive: true,
      isFeatured: true,
      popularityScore: 98,
      mainImageUrl: '/src/assets/images/hero_luxury_supercar_1797527623850.jpg',
      createdAt: '2026-01-15T10:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'car-ferrari-roma',
      name: 'Ferrari Roma Spider Atelier',
      brand: 'Ferrari',
      model: 'Roma Atelier',
      year: 2026,
      pricePerDay: 1650,
      categoryId: 'cat-gt',
      transmission: 'Dual-Clutch' as const,
      fuelType: 'Petrol' as const,
      engine: '3.9L Twin-Turbo V8',
      horsepower: 612,
      topSpeedKmh: 320,
      acceleration0to100: '3.4 s',
      seats: 4,
      color: 'Rosso Mugello Metallic',
      description:
        'Timeless Maranello proportions paired with an 8-speed F1 dual-clutch transmission, sculpted Italian bodywork, and hand-stitched full-grain cockpit trim.',
      isAvailable: true,
      isActive: true,
      isFeatured: true,
      popularityScore: 96,
      mainImageUrl: '/src/assets/images/car_crimson_gt_1797527626645.jpg',
      createdAt: '2026-01-22T10:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'car-vantage-f1',
      name: 'Aston Martin Vantage V8',
      brand: 'Aston Martin',
      model: 'Vantage',
      year: 2025,
      pricePerDay: 1120,
      categoryId: 'cat-supercar',
      transmission: 'Automatic' as const,
      fuelType: 'Petrol' as const,
      engine: '4.0L Twin-Turbo V8',
      horsepower: 656,
      topSpeedKmh: 325,
      acceleration0to100: '3.5 s',
      seats: 2,
      color: 'Liquid Titanium Silver',
      description:
        'Sharp front-mid-engine balance, forged 21-inch multi-spoke wheels, and an unmistakable V8 exhaust note tuned for coastal canyons.',
      isAvailable: true,
      isActive: true,
      isFeatured: true,
      popularityScore: 91,
      mainImageUrl: '/src/assets/images/car_silver_coupe_1797527623265.jpg',
      createdAt: '2026-02-05T10:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'car-etron-gt-rs',
      name: 'Audi RS e-tron GT Performance',
      brand: 'Audi',
      model: 'RS e-tron GT',
      year: 2026,
      pricePerDay: 890,
      categoryId: 'cat-electric',
      transmission: 'Single-Speed EV' as const,
      fuelType: 'Electric' as const,
      engine: 'Dual-Motor Quattro 912 PS',
      horsepower: 912,
      topSpeedKmh: 250,
      acceleration0to100: '2.5 s',
      seats: 4,
      color: 'Satin Pearl & Carbon',
      description:
        'Instant electric torque delivery with active air suspension, 800-volt ultra-fast charging architecture, and whisper-quiet grand touring refinement.',
      isAvailable: true,
      isActive: true,
      isFeatured: false,
      popularityScore: 88,
      mainImageUrl: '/src/assets/images/car_electric_sedan_1797527627254.jpg',
      createdAt: '2026-02-18T10:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'car-bentayga-speed',
      name: 'Bentley Bentayga Speed Edition',
      brand: 'Bentley',
      model: 'Bentayga Speed',
      year: 2025,
      pricePerDay: 1290,
      categoryId: 'cat-suv',
      transmission: 'Automatic' as const,
      fuelType: 'Hybrid' as const,
      engine: '4.0L V8 Twin-Turbo Hybrid',
      horsepower: 641,
      topSpeedKmh: 290,
      acceleration0to100: '3.9 s',
      seats: 5,
      color: 'Anthracite Graphite',
      description:
        'Bespoke Crewe craftsmanship with all-wheel air-ride composure, acoustic laminated glass, and spacious executive rear accommodation.',
      isAvailable: true,
      isActive: true,
      isFeatured: true,
      popularityScore: 89,
      mainImageUrl: '/src/assets/images/car_obsidian_suv_1797527627206.jpg',
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'car-amg-gt-black',
      name: 'Mercedes-AMG GT 63 S E-Performance',
      brand: 'Mercedes-AMG',
      model: 'GT 63 S',
      year: 2026,
      pricePerDay: 1180,
      categoryId: 'cat-sedan',
      transmission: 'Dual-Clutch' as const,
      fuelType: 'Hybrid' as const,
      engine: '4.0L V8 Biturbo + Electric Drive',
      horsepower: 805,
      topSpeedKmh: 316,
      acceleration0to100: '2.8 s',
      seats: 4,
      color: 'Obsidian Anthracite',
      description:
        'Four-door super-coupe precision with rear-axle steering, Formula 1 derived hybrid boost, and executive touring comfort.',
      isAvailable: true,
      isActive: true,
      isFeatured: false,
      popularityScore: 85,
      mainImageUrl: '/src/assets/images/car_silver_coupe_1797527623265.jpg',
      createdAt: '2026-03-10T10:00:00.000Z',
      updatedAt: now,
    },
  ];

  const carImages = [
    // DBS 770
    { id: 'img-1', carId: 'car-dbs-770', url: '/src/assets/images/hero_luxury_supercar_1797527623850.jpg', type: ImageType.EXTERIOR, caption: 'Front three-quarter showroom profile', sortOrder: 1 },
    { id: 'img-2', carId: 'car-dbs-770', url: '/src/assets/images/car_silver_coupe_1797527623265.jpg', type: ImageType.EXTERIOR, caption: 'Sculpted aerodynamic flank detail', sortOrder: 2 },
    { id: 'img-3', carId: 'car-dbs-770', url: '/src/assets/images/interior_luxury_cockpit_1797527627771.jpg', type: ImageType.INTERIOR, caption: 'Carbon fiber driver cockpit and paddle shifters', sortOrder: 1 },
    // Ferrari Roma
    { id: 'img-4', carId: 'car-ferrari-roma', url: '/src/assets/images/car_crimson_gt_1797527626645.jpg', type: ImageType.EXTERIOR, caption: 'Side profile in Rosso Mugello', sortOrder: 1 },
    { id: 'img-5', carId: 'car-ferrari-roma', url: '/src/assets/images/hero_luxury_supercar_1797527623850.jpg', type: ImageType.EXTERIOR, caption: 'Evening gallery stance', sortOrder: 2 },
    { id: 'img-6', carId: 'car-ferrari-roma', url: '/src/assets/images/interior_luxury_cockpit_1797527627771.jpg', type: ImageType.INTERIOR, caption: 'Hand-stitched leather cockpit & telemetry cluster', sortOrder: 1 },
    // Vantage
    { id: 'img-7', carId: 'car-vantage-f1', url: '/src/assets/images/car_silver_coupe_1797527623265.jpg', type: ImageType.EXTERIOR, caption: 'Liquid Titanium Silver studio presentation', sortOrder: 1 },
    { id: 'img-8', carId: 'car-vantage-f1', url: '/src/assets/images/interior_luxury_cockpit_1797527627771.jpg', type: ImageType.INTERIOR, caption: 'Alcantara & carbon cockpit instrumentation', sortOrder: 1 },
    // e-tron GT
    { id: 'img-9', carId: 'car-etron-gt-rs', url: '/src/assets/images/car_electric_sedan_1797527627254.jpg', type: ImageType.EXTERIOR, caption: 'Pearl white aerodynamic front fascia', sortOrder: 1 },
    { id: 'img-10', carId: 'car-etron-gt-rs', url: '/src/assets/images/interior_luxury_cockpit_1797527627771.jpg', type: ImageType.INTERIOR, caption: 'Minimalist digital driver interface', sortOrder: 1 },
    // Bentayga (photo-only vehicle, no 3D model)
    { id: 'img-11', carId: 'car-bentayga-speed', url: '/src/assets/images/car_obsidian_suv_1797527627206.jpg', type: ImageType.EXTERIOR, caption: 'Anthracite Graphite architectural pavilion stance', sortOrder: 1 },
    { id: 'img-12', carId: 'car-bentayga-speed', url: '/src/assets/images/interior_luxury_cockpit_1797527627771.jpg', type: ImageType.INTERIOR, caption: 'Quilted leather cabin & center console', sortOrder: 1 },
    // AMG GT (photo-only vehicle, no 3D model)
    { id: 'img-13', carId: 'car-amg-gt-black', url: '/src/assets/images/car_silver_coupe_1797527623265.jpg', type: ImageType.EXTERIOR, caption: 'Front splitter & forged wheel profile', sortOrder: 1 },
    { id: 'img-14', carId: 'car-amg-gt-black', url: '/src/assets/images/interior_luxury_cockpit_1797527627771.jpg', type: ImageType.INTERIOR, caption: 'Performance cockpit & drive selector', sortOrder: 1 },
  ];

  // 4 vehicles have real uploaded GLB exterior+interior models; 2 vehicles are photos-only
  const carModels3D = [
    {
      id: 'm3d-1',
      carId: 'car-dbs-770',
      exteriorModelUrl: '/uploads/models/aston-dbs-exterior.glb',
      interiorModelUrl: '/uploads/models/cockpit-sport-interior.glb',
      format: 'GLB' as const,
      fileSizeBytes: (modelSizes['aston-dbs-exterior.glb'] || 0) + (modelSizes['cockpit-sport-interior.glb'] || 0),
      uploadedAt: '2026-01-15T10:15:00.000Z',
    },
    {
      id: 'm3d-2',
      carId: 'car-ferrari-roma',
      exteriorModelUrl: '/uploads/models/ferrari-roma-exterior.glb',
      interiorModelUrl: '/uploads/models/cockpit-sport-interior.glb',
      format: 'GLB' as const,
      fileSizeBytes: (modelSizes['ferrari-roma-exterior.glb'] || 0) + (modelSizes['cockpit-sport-interior.glb'] || 0),
      uploadedAt: '2026-01-22T10:15:00.000Z',
    },
    {
      id: 'm3d-3',
      carId: 'car-vantage-f1',
      exteriorModelUrl: '/uploads/models/aston-vantage-exterior.glb',
      interiorModelUrl: '/uploads/models/cockpit-gt-interior.glb',
      format: 'GLB' as const,
      fileSizeBytes: (modelSizes['aston-vantage-exterior.glb'] || 0) + (modelSizes['cockpit-gt-interior.glb'] || 0),
      uploadedAt: '2026-02-05T10:15:00.000Z',
    },
    {
      id: 'm3d-4',
      carId: 'car-etron-gt-rs',
      exteriorModelUrl: '/uploads/models/porsche-taycan-exterior.glb',
      interiorModelUrl: '/uploads/models/cockpit-gt-interior.glb',
      format: 'GLB' as const,
      fileSizeBytes: (modelSizes['porsche-taycan-exterior.glb'] || 0) + (modelSizes['cockpit-gt-interior.glb'] || 0),
      uploadedAt: '2026-02-18T10:15:00.000Z',
    },
  ];

  const bookings = [
    {
      id: 'bkg-1001',
      referenceCode: 'RNT-2026-8841',
      userId: 'usr-cust-01',
      carId: 'car-dbs-770',
      pickupDate: '2026-10-10',
      returnDate: '2026-10-14',
      pickupLocation: 'Beverly Hills Flagship Hub',
      customerName: 'Alexander Mercer',
      customerEmail: 'alex.mercer@example.com',
      customerPhone: '+1 (415) 890-3321',
      addons: { chauffeur: false, trackInsurance: true, conciergeDelivery: true },
      totalDays: 4,
      baseAmount: 5800,
      addonsAmount: 650,
      taxAmount: 516,
      totalPrice: 6966,
      status: BookingStatus.COMPLETED,
      notes: 'Airport tarmac delivery requested.',
      createdAt: '2026-10-01T14:00:00.000Z',
      updatedAt: '2026-10-14T18:00:00.000Z',
    },
    {
      id: 'bkg-1002',
      referenceCode: 'RNT-2026-9104',
      userId: 'usr-cust-02',
      carId: 'car-ferrari-roma',
      pickupDate: '2026-12-24',
      returnDate: '2026-12-28',
      pickupLocation: 'Geneva Private Aviation Terminal',
      customerName: 'Sophia Laurent',
      customerEmail: 'sophia.laurent@example.com',
      customerPhone: '+41 44 580 12 90',
      addons: { chauffeur: false, trackInsurance: true, conciergeDelivery: false },
      totalDays: 4,
      baseAmount: 6600,
      addonsAmount: 480,
      taxAmount: 566.4,
      totalPrice: 7646.4,
      status: BookingStatus.CONFIRMED,
      notes: 'Winter tires fitted per alpine itinerary.',
      createdAt: '2026-12-02T09:15:00.000Z',
      updatedAt: '2026-12-02T11:30:00.000Z',
    },
    {
      id: 'bkg-1003',
      referenceCode: 'RNT-2026-9342',
      userId: 'usr-cust-01',
      carId: 'car-bentayga-speed',
      pickupDate: '2026-12-29',
      returnDate: '2027-01-02',
      pickupLocation: 'Beverly Hills Flagship Hub',
      customerName: 'Alexander Mercer',
      customerEmail: 'alex.mercer@example.com',
      customerPhone: '+1 (415) 890-3321',
      addons: { chauffeur: true, trackInsurance: false, conciergeDelivery: true },
      totalDays: 4,
      baseAmount: 5160,
      addonsAmount: 1170,
      taxAmount: 506.4,
      totalPrice: 6836.4,
      status: BookingStatus.PENDING,
      notes: 'Chauffeur standby for New Year gala.',
      createdAt: '2026-12-15T16:40:00.000Z',
      updatedAt: '2026-12-15T16:40:00.000Z',
    },
  ];

  const payments = [
    {
      id: 'pay-1001',
      bookingId: 'bkg-1001',
      userId: 'usr-cust-01',
      amount: 6966,
      currency: 'USD',
      method: 'CARD' as const,
      last4: '4829',
      status: PaymentStatus.PAID,
      transactionRef: 'TXN-994821-US',
      createdAt: '2026-10-01T14:01:00.000Z',
    },
    {
      id: 'pay-1002',
      bookingId: 'bkg-1002',
      userId: 'usr-cust-02',
      amount: 7646.4,
      currency: 'USD',
      method: 'CARD' as const,
      last4: '9012',
      status: PaymentStatus.PAID,
      transactionRef: 'TXN-995310-CH',
      createdAt: '2026-12-02T09:16:00.000Z',
    },
    {
      id: 'pay-1003',
      bookingId: 'bkg-1003',
      userId: 'usr-cust-01',
      amount: 6836.4,
      currency: 'USD',
      method: 'CONCIERGE_INVOICE' as const,
      last4: '0000',
      status: PaymentStatus.PENDING,
      transactionRef: 'INV-996001-US',
      createdAt: '2026-12-15T16:40:00.000Z',
    },
  ];

  const reviews = [
    {
      id: 'rev-1',
      carId: 'car-dbs-770',
      userId: 'usr-cust-01',
      authorName: 'Alexander Mercer',
      authorRole: 'Managing Partner, Mercer Capital',
      rating: 5,
      comment:
        'Delivered spotless directly to Van Nuys tarmac 20 minutes before wheels-down. The V12 DBS 770 performed flawlessly along Pacific Coast Highway.',
      createdAt: '2026-10-16T10:00:00.000Z',
    },
    {
      id: 'rev-2',
      carId: 'car-ferrari-roma',
      userId: 'usr-cust-02',
      authorName: 'Sophia Laurent',
      authorRole: 'Architectural Director, Studio Laurent',
      rating: 5,
      comment:
        'Inspecting the exact vehicle in 3D before booking gave complete confidence, and the physical handover in Geneva took under four minutes.',
      createdAt: '2026-11-12T12:30:00.000Z',
    },
    {
      id: 'rev-3',
      carId: 'car-etron-gt-rs',
      userId: 'usr-cust-01',
      authorName: 'Marcus Sterling',
      authorRole: 'Principal, Sterling Ventures',
      rating: 5,
      comment:
        'Effortless silent acceleration and white-glove concierge communication throughout our three-day Napa retreat.',
      createdAt: '2026-11-28T16:45:00.000Z',
    },
  ];

  const settings = {
    siteName: 'RENTACAR',
    heroHeadline: 'FIND YOUR PERFECT DRIVE',
    heroSubtitle: 'Premium Cars. Exceptional Experiences.',
    contactEmail: 'contact@rentacar.com',
    contactPhone: '502010818',
    headquartersAddress: 'Tajikistan,Duwanbe',
    taxRatePercent: 8,
    currency: 'USD',
    maintenanceBanner: '',
    updatedAt: now,
  };

  return {
    users,
    categories,
    cars,
    carImages,
    carModels3D,
    bookings,
    payments,
    reviews,
    refreshTokens: [],
    contactInquiries: [],
    settings,
  };
}

let cachedDb: DatabaseSchema | null = null;

export function getDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const modelSizes = ensureSeededGlbModels(MODELS_DIR);

  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      cachedDb = JSON.parse(raw) as DatabaseSchema;
      return cachedDb;
    } catch (err) {
      console.error('Failed to parse existing database file, re-initializing seed:', err);
    }
  }

  cachedDb = createInitialSeedData(modelSizes);
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: DatabaseSchema): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
  cachedDb = db;
}

export function sanitizeUser(user: DatabaseSchema['users'][number]) {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}
