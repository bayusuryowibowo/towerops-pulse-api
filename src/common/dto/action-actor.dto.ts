import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class ActionActorDto {
  @ApiPropertyOptional({
    description:
      'Optional actor user id. Omit to perform the action as system.',
    example: '6f2f8334-fd07-4d43-a427-15f34d88cc69',
  })
  @IsOptional()
  @IsUUID()
  userId?: string;
}
