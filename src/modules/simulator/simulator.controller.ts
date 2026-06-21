import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SimulatorService } from './simulator.service';

@ApiTags('simulator')
@Controller('simulator')
export class SimulatorController {
  constructor(private readonly simulatorService: SimulatorService) {}

  @Get('options')
  @ApiOperation({ summary: 'Return simulator dropdown options and presets' })
  getOptions() {
    return this.simulatorService.getOptions();
  }
}
