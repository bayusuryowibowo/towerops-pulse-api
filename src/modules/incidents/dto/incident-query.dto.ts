import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { ImpactLevel, IncidentStatus, Severity } from '../../../common/enums';

export class IncidentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: IncidentStatus,
  })
  @IsOptional()
  @IsEnum(IncidentStatus)
  status?: IncidentStatus;

  @ApiPropertyOptional({
    enum: Severity,
  })
  @IsOptional()
  @IsEnum(Severity)
  severity?: Severity;

  @ApiPropertyOptional({
    enum: ImpactLevel,
  })
  @IsOptional()
  @IsEnum(ImpactLevel)
  impactLevel?: ImpactLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  towerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  clusterId?: string;

  @ApiPropertyOptional({
    description:
      'When true, returns non-resolved and non-closed incidents only.',
  })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({
    description: 'Search by incident code, title, description, or tower code.',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
