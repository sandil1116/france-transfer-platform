import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  pickupAddress: string;

  @IsString()
  @IsNotEmpty()
  dropoffAddress: string;

  @IsDateString()
  pickupDateTime: string;

  @IsOptional()
  @IsString()
  flightNumber?: string;

  @IsInt()
  @Min(1)
  @Max(20)
  passengerCount: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(30)
  luggageCount?: number;

  @IsOptional()
  @IsString()
  specialRequests?: string;
}