export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'CUSTOMER';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED' | 'FAILED';

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  driverLicense: string;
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
}

export interface CarImage {
  id: string;
  carId: string;
  url: string;
  type: 'MAIN' | 'EXTERIOR' | 'INTERIOR';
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

export interface Review {
  id: string;
  carId: string;
  userId: string;
  authorName: string;
  authorRole: string;
  rating: number;
  comment: string;
  createdAt: string;
  carName?: string;
}

export interface Car {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  pricePerDay: number;
  categoryId: string;
  category: Category | null;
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
  images: CarImage[];
  exteriorImages: CarImage[];
  interiorImages: CarImage[];
  model3d: CarModel3D | null;
  reviews: Review[];
  avgRating: number;
  reviewCount: number;
  similarCars?: Car[];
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
  car?: Car | null;
  customer?: User | null;
  payment?: Payment | null;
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

export interface AnalyticsOverview {
  kpis: {
    totalCars: number;
    availableCars: number;
    reservedCars: number;
    totalBookings: number;
    totalUsers: number;
    realizedRevenue: number;
    pendingRevenue: number;
    models3dCount: number;
  };
  statusBreakdown: Array<{ status: BookingStatus; count: number }>;
  categoryBreakdown: Array<{ category: string; carsCount: number; bookingsCount: number; revenue: number }>;
  topVehicles: Array<{
    id: string;
    name: string;
    brand: string;
    pricePerDay: number;
    bookingsCount: number;
    revenue: number;
    has3dModel: boolean;
  }>;
  monthlyRevenue: Array<{ month: string; revenue: number; bookings: number }>;
}

export interface AdminUserRecord extends User {
  bookingCount: number;
  totalSpent: number;
  bookings: Array<Booking & { carName: string }>;
}
