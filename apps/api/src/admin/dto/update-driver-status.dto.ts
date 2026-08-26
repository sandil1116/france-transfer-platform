import { IsEnum } from 'class-validator';
import { DriverStatus } from '../../generated/prisma/enums';

export class UpdateDriverStatusDto {
  @IsEnum(DriverStatus)
  status: DriverStatus;
}   