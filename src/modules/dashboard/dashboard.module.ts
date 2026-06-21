import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Alert } from '../alerts/entities/alert.entity';
import { Incident } from '../incidents/entities/incident.entity';
import { TowerSite } from '../towers/entities/tower-site.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [TypeOrmModule.forFeature([TowerSite, Alert, Incident])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
