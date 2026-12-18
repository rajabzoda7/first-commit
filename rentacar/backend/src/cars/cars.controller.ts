import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CarsService } from './cars.service';

@ApiTags('Cars')
@Controller('cars')
export class CarsController {
  constructor(private readonly carsService: CarsService) {}

  @Get()
  @ApiOperation({ summary: 'List and filter available vehicles' })
  findAll(@Query() query: Record<string, string>) {
    return this.carsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vehicle details including gallery and 3D model' })
  findOne(@Param('id') id: string) {
    return this.carsService.findOne(id);
  }
}
