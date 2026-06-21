import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({
    example: 'TSEL-JKT-001',
  })
  @IsString()
  towerCode: string;

  @ApiPropertyOptional({
    example: 'DEVICE-RADIO-001',
  })
  @IsOptional()
  @IsString()
  deviceCode?: string;

  @ApiPropertyOptional({
    description: 'Defaults to current server timestamp when omitted.',
    example: '2026-06-21T09:00:00.000Z',
  })
  @IsOptional()
  @IsISO8601()
  eventTime?: string;

  @ApiPropertyOptional({
    example: 25,
    maximum: 100,
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  signalStrength?: number;

  @ApiPropertyOptional({
    example: 800,
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  latencyMs?: number;

  @ApiPropertyOptional({
    example: 8.5,
    maximum: 100,
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(100)
  packetLossPercent?: number;

  @ApiPropertyOptional({
    example: 15,
    maximum: 100,
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(100)
  batteryPercent?: number;

  @ApiPropertyOptional({
    enum: PowerSource,
    example: PowerSource.BATTERY,
  })
  @IsOptional()
  @IsEnum(PowerSource)
  powerSource?: PowerSource;

  @ApiPropertyOptional({
    example: 38.5,
  })
  @IsOptional()
  @Type(() => Number)
  temperatureCelsius?: number;

  @ApiPropertyOptional({
    example: {},
  })
  @IsOptional()
  @IsObject()
  rawPayload?: Record<string, unknown>;
}
