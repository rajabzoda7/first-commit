import { Body, Controller, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';

@ApiTags('Bookings')
@ApiBearerAuth()
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a vehicle reservation' })
  create(@Req() req: { user?: { sub: string } }, @Body() body: any) {
    return this.bookingsService.create(req.user?.sub || '', body);
  }
}
