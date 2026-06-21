import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ActionActorDto } from '../../common/dto/action-actor.dto';
import { IncidentsService } from './incidents.service';

@ApiTags('incidents')
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Get()
  @ApiOperation({ summary: 'List incidents' })
  findAll() {
    return this.incidentsService.findAll();
  }

  @Post(':id/acknowledge')
  @ApiOperation({ summary: 'Acknowledge an incident' })
  acknowledge(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ActionActorDto,
  ) {
    return this.incidentsService.acknowledge(id, dto);
  }

  @Post(':id/resolve')
  @ApiOperation({ summary: 'Resolve an incident' })
  resolve(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ActionActorDto,
  ) {
    return this.incidentsService.resolve(id, dto);
  }

  @Get(':id/logs')
  @ApiOperation({ summary: 'List incident timeline logs' })
  findLogs(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.incidentsService.findLogs(id);
  }
}
