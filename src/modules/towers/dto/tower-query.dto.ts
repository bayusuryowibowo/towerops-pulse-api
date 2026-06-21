import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { TowerStatus } from '../../../common/enums';

export class TowerQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description:
      'Search by tower code, name, vendor, address, city, or cluster.',
    example: 'TSEL-JKT',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: TowerStatus,
  })
  @IsOptional()
  @IsEnum(TowerStatus)
  status?: TowerStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  cityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  clusterId?: string;
}
