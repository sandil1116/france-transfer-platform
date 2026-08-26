import { IsEnum } from 'class-validator';
import { VehicleStatus } from '../../generated/prisma/enums';

export class UpdateVehicleStatusDto {
  @IsEnum(VehicleStatus)
  status: VehicleStatus;
}