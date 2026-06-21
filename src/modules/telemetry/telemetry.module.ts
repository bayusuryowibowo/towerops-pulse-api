import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule } from '../alert-rules/entities/alert-rule.entity';
import { Alert } from '../alerts/entities/alert.entity';
import { RealtimeModule } from '../realtime/realtime.module';
import { TowerCurrentStatus } from '../towers/entities/tower-current-status.entity';
import { TowerDevice } from '../towers/entities/tower-device.entity';
import { TowerSite } from '../towers/entities/tower-site.entity';
import { TelemetryEvent } from './entities/telemetry-event.entity';
import { TelemetryController } from './telemetry.controller';
import { TelemetryService } from './telemetry.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TelemetryEvent,
      TowerSite,
      TowerDevice,
      TowerCurrentStatus,
      AlertRule,
      Alert,
    ]),
    RealtimeModule,
  ],
  controllers: [TelemetryController],
  providers: [TelemetryService],
  exports: [TelemetryService],
})
export class TelemetryModule {}
