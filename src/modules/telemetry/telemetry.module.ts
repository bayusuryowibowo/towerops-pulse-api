import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertsModule } from '../alerts/alerts.module';
import { IncidentsModule } from '../incidents/incidents.module';
import { TowerDevice } from '../towers/entities/tower-device.entity';
import { TowerSite } from '../towers/entities/tower-site.entity';
import { TowersModule } from '../towers/towers.module';
import { TelemetryEvent } from './entities/telemetry-event.entity';
import { TelemetryHistoryService } from './telemetry-history.service';
import { TelemetryIngestionService } from './telemetry-ingestion.service';
import { TelemetryController } from './telemetry.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([TelemetryEvent, TowerSite, TowerDevice]),
    TowersModule,
    AlertsModule,
    IncidentsModule,
  ],
  controllers: [TelemetryController],
  providers: [TelemetryIngestionService, TelemetryHistoryService],
  exports: [TelemetryIngestionService, TelemetryHistoryService],
})
export class TelemetryModule {}
