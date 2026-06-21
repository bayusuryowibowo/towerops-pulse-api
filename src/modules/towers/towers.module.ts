import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Alert } from '../alerts/entities/alert.entity';
import { IncidentLog } from '../incidents/entities/incident-log.entity';
import { Incident } from '../incidents/entities/incident.entity';
import { RealtimeModule } from '../realtime/realtime.module';
import { TelemetryEvent } from '../telemetry/entities/telemetry-event.entity';
import { TowerCurrentStatus } from './entities/tower-current-status.entity';
import { TowerDevice } from './entities/tower-device.entity';
import { TowerSite } from './entities/tower-site.entity';
import { TowerStatusService } from './tower-status.service';
import { TowersController } from './towers.controller';
import { TowersService } from './towers.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TowerSite,
      TowerDevice,
      TowerCurrentStatus,
      TelemetryEvent,
      Alert,
      Incident,
      IncidentLog,
    ]),
    RealtimeModule,
  ],
  controllers: [TowersController],
  providers: [TowersService, TowerStatusService],
  exports: [TypeOrmModule, TowersService, TowerStatusService],
})
export class TowersModule {}
