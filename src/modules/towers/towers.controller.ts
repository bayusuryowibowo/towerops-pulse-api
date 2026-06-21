import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { TowerQueryDto } from './dto/tower-query.dto';
import { TowersService } from './towers.service';

@ApiTags('towers')
@Controller('towers')
export class TowersController {
  constructor(private readonly towersService: TowersService) {}

  @Get()
  @ApiOperation({ summary: 'List tower sites' })
  findAll(@Query() query: TowerQueryDto) {
    return this.towersService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one tower site by id' })
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.towersService.findOne(id);
  }

  @Get(':id/alerts')
  @ApiOperation({ summary: 'List alerts for one tower' })
  findAlerts(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.towersService.findAlerts(id);
  }

  @Get(':id/timeline')
  @ApiOperation({ summary: 'List timeline events for one tower' })
  findTimeline(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.towersService.findTimeline(id);
  }
}
