import { Type } from 'class-transformer';
import {
  IsEnum,
  IsISO8601,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { PowerSource } from '../../../common/enums';

export class HeartbeatDto {
  @IsString()
  towerCode: string;

  @IsOptional()
  @IsString()
  deviceCode?: string;

  @IsISO8601()
  eventTime: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  signalStrength?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  latencyMs?: number;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(100)
  packetLossPercent?: number;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(100)
  batteryPercent?: number;

  @IsOptional()
  @IsEnum(PowerSource)
  powerSource?: PowerSource;

  @IsOptional()
  @Type(() => Number)
  temperatureCelsius?: number;

  @IsOptional()
  @IsObject()
  rawPayload?: Record<string, unknown>;
}
