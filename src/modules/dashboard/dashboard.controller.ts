import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Return dashboard KPI, feed, and chart summary' })
  getSummary() {
    return this.dashboardService.getSummary();
  }

  @Get('region-health')
  @ApiOperation({ summary: 'Return region, city, and cluster tower health' })
  getRegionHealth() {
    return this.dashboardService.getRegionHealth();
  }
}
