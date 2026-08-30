import {
  IsEnum,
  IsNumber,
  IsPositive,
  IsDateString,
} from 'class-validator';

import { ServiceType } from '../../generated/prisma/enums';

export class QuoteDto {
  @IsEnum(ServiceType)
  serviceType!: ServiceType;

  @IsNumber()
  @IsPositive()
  distanceKm!: number;

  @IsDateString()
  pickupDateTime!: string;
}