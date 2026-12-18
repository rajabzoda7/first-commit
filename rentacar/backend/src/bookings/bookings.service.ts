import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    dto: {
      carId: string;
      pickupDate: string;
      returnDate: string;
      pickupLocation: string;
      customerName: string;
      customerEmail: string;
      customerPhone: string;
    },
  ) {
    const start = new Date(dto.pickupDate);
    const end = new Date(dto.returnDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw new BadRequestException('Return date must be after pickup date.');
    }

    const car = await this.prisma.car.findUnique({ where: { id: dto.carId } });
    if (!car || !car.isActive) throw new NotFoundException('Vehicle not found.');
    if (!car.isAvailable) throw new ConflictException('Vehicle is currently unavailable.');

    const overlap = await this.prisma.booking.findFirst({
      where: {
        carId: car.id,
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.PENDING] },
        AND: [{ pickupDate: { lt: end } }, { returnDate: { gt: start } }],
      },
    });
    if (overlap) {
      throw new ConflictException('Vehicle is already reserved for the selected dates.');
    }

    const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    const baseAmount = totalDays * car.pricePerDay;
    const taxAmount = Math.round(baseAmount * 0.08 * 100) / 100;
    const totalPrice = baseAmount + taxAmount;

    return this.prisma.booking.create({
      data: {
        referenceCode: `RNT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        userId,
        carId: car.id,
        pickupDate: start,
        returnDate: end,
        pickupLocation: dto.pickupLocation,
        customerName: dto.customerName,
        customerEmail: dto.customerEmail,
        customerPhone: dto.customerPhone,
        totalDays,
        baseAmount,
        addonsAmount: 0,
        taxAmount,
        totalPrice,
        status: BookingStatus.PENDING,
      },
    });
  }
}
