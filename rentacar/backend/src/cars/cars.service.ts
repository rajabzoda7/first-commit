import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CarsService {
  constructor(private prisma: PrismaService) {}

  findAll(query: { brand?: string; categoryId?: string; transmission?: string; fuelType?: string; sort?: string }) {
    return this.prisma.car.findMany({
      where: {
        isActive: true,
        ...(query.brand ? { brand: query.brand } : {}),
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(query.transmission ? { transmission: query.transmission } : {}),
        ...(query.fuelType ? { fuelType: query.fuelType } : {}),
      },
      include: { category: true, images: true, model3D: true },
      orderBy:
        query.sort === 'price_asc'
          ? { pricePerDay: 'asc' }
          : query.sort === 'price_desc'
            ? { pricePerDay: 'desc' }
            : query.sort === 'newest'
              ? { year: 'desc' }
              : { popularityScore: 'desc' },
    });
  }

  async findOne(id: string) {
    const car = await this.prisma.car.findUnique({
      where: { id },
      include: { category: true, images: true, model3D: true, reviews: true },
    });
    if (!car) throw new NotFoundException('Vehicle not found');
    return car;
  }
}
