import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HeartbeatDto } from './dto/heartbeat.dto';
import { TelemetryQueryDto } from './dto/telemetry-query.dto';
import { TelemetryHistoryService } from './telemetry-history.service';
import { TelemetryIngestionService } from './telemetry-ingestion.service';

@ApiTags('telemetry')
@Controller('telemetry')
export class TelemetryController {
  constructor(
    private readonly telemetryIngestionService: TelemetryIngestionService,
    private readonly telemetryHistoryService: TelemetryHistoryService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List telemetry events for charts and history' })
  findAll(@Query() query: TelemetryQueryDto) {
    return this.telemetryHistoryService.findAll(query);
  }

  @Post('heartbeat')
  @ApiOperation({ summary: 'Ingest tower heartbeat or metric event' })
  receiveHeartbeat(@Body() dto: HeartbeatDto) {
    return this.telemetryIngestionService.receiveHeartbeat(dto);
  }
}
