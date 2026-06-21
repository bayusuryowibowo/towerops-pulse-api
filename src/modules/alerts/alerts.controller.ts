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
import { AlertsService } from './alerts.service';

@ApiTags('alerts')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'List alerts' })
  findAll() {
    return this.alertsService.findAll();
  }

  @Post(':id/acknowledge')
  @ApiOperation({ summary: 'Acknowledge an alert' })
  acknowledge(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ActionActorDto,
  ) {
    return this.alertsService.acknowledge(id, dto);
  }

  @Post(':id/resolve')
  @ApiOperation({ summary: 'Resolve an alert' })
  resolve(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ActionActorDto,
  ) {
    return this.alertsService.resolve(id, dto);
  }
}
