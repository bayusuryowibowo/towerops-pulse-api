import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HeartbeatDto } from './dto/heartbeat.dto';
import { TelemetryService } from './telemetry.service';

@ApiTags('telemetry')
@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Post('heartbeat')
  @ApiOperation({ summary: 'Ingest tower heartbeat or metric event' })
  receiveHeartbeat(@Body() dto: HeartbeatDto) {
    return this.telemetryService.receiveHeartbeat(dto);
  }
}
