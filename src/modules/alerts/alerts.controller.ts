import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ActionActorDto } from '../../common/dto/action-actor.dto';
import { AlertQueryDto } from './dto/alert-query.dto';
import { AlertsService } from './alerts.service';

@ApiTags('alerts')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'List alerts' })
  findAll(@Query() query: AlertQueryDto) {
    return this.alertsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one alert by id' })
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.alertsService.findOne(id);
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
