import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsString,
} from 'class-validator';

import { ServiceType } from '../../generated/prisma/enums';

export class RouteQuoteDto {
  @IsEnum(ServiceType)
  serviceType!: ServiceType;

  @IsString()
  @IsNotEmpty()
  pickupAddress!: string;

  @IsString()
  @IsNotEmpty()
  dropoffAddress!: string;

  @IsDateString()
  pickupDateTime!: string;
}