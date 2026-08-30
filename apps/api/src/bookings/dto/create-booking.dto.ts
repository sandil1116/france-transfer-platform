import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  Min,
} from 'class-validator';

import { ServiceType } from '../../generated/prisma/enums';

export class CreateBookingDto {
  @IsEnum(ServiceType)
  serviceType!: ServiceType;

  @IsNumber()
  @IsPositive()
  distanceKm!: number;

  @IsString()
  @IsNotEmpty()
  pickupAddress!: string;

  @IsString()
  @IsNotEmpty()
  dropoffAddress!: string;

  @IsDateString()
  pickupDateTime!: string;

  @IsOptional()
  @IsString()
  flightNumber?: string;

  @IsInt()
  @Min(1)
  @Max(20)
  passengerCount!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(30)
  luggageCount?: number;

  @IsOptional()
  @IsString()
  specialRequests?: string;
}