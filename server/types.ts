export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  CUSTOMER = 'CUSTOMER',
}

export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  REFUNDED = 'REFUNDED',
  FAILED = 'FAILED',
}

export enum ImageType {
  MAIN = 'MAIN',
  EXTERIOR = 'EXTERIOR',
  INTERIOR = 'INTERIOR',
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  driverLicense: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  createdAt: string;
}

export interface CarImage {
  id: string;
  carId: string;
  url: string;
  type: ImageType;
  caption: string;
  sortOrder: number;
}

export interface CarModel3D {
  id: string;
  carId: string;
  exteriorModelUrl: string | null;
  interiorModelUrl: string | null;
  format: 'GLB' | 'GLTF';
  fileSizeBytes: number;
  uploadedAt: string;
}

export interface Car {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  pricePerDay: number;
  categoryId: string;
  transmission: 'Automatic' | 'Dual-Clutch' | 'Single-Speed EV' | 'Manual';
  fuelType: 'Petrol' | 'Hybrid' | 'Electric';
  engine: string;
  horsepower: number;
  topSpeedKmh: number;
  acceleration0to100: string;
  seats: number;
  color: string;
  description: string;
  isAvailable: boolean;
  isActive: boolean;
  isFeatured: boolean;
  popularityScore: number;
  mainImageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  referenceCode: string;
  userId: string;
  carId: string;
  pickupDate: string;
  returnDate: string;
  pickupLocation: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addons: {
    chauffeur: boolean;
    trackInsurance: boolean;
    conciergeDelivery: boolean;
  };
  totalDays: number;
  baseAmount: number;
  addonsAmount: number;
  taxAmount: number;
  totalPrice: number;
  status: BookingStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  userId: string;
  amount: number;
  currency: string;
  method: 'CARD' | 'WIRE' | 'CONCIERGE_INVOICE';
  last4: string;
  status: PaymentStatus;
  transactionRef: string;
  createdAt: string;
}

export interface Review {
  id: string;
  carId: string;
  userId: string;
  authorName: string;
  authorRole: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  revoked: boolean;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface SiteSettings {
  siteName: string;
  heroHeadline: string;
  heroSubtitle: string;
  contactEmail: string;
  contactPhone: string;
  headquartersAddress: string;
  taxRatePercent: number;
  currency: string;
  maintenanceBanner: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  users: User[];
  categories: Category[];
  cars: Car[];
  carImages: CarImage[];
  carModels3D: CarModel3D[];
  bookings: Booking[];
  payments: Payment[];
  reviews: Review[];
  refreshTokens: RefreshTokenRecord[];
  contactInquiries: ContactInquiry[];
  settings: SiteSettings;
}
