import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class TelemetryQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  towerId?: string;

  @ApiPropertyOptional({
    example: 'TSEL-JKT-001',
  })
  @IsOptional()
  @IsString()
  towerCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  deviceId?: string;

  @ApiPropertyOptional({
    example: 'DEVICE-RADIO-001',
  })
  @IsOptional()
  @IsString()
  deviceCode?: string;

  @ApiPropertyOptional({
    example: '2026-06-21T00:00:00.000Z',
  })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({
    example: '2026-06-22T00:00:00.000Z',
  })
  @IsOptional()
  @IsISO8601()
  to?: string;

  @ApiPropertyOptional({
    default: 100,
    maximum: 500,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit = 100;
}
