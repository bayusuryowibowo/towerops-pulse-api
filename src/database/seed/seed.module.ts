import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import appConfig from '../../config/app.config';
import databaseConfig from '../../config/database.config';
import redisConfig from '../../config/redis.config';
import { DatabaseModule } from '../database.module';
import { AlertRule } from '../../modules/alert-rules/entities/alert-rule.entity';
import { Alert } from '../../modules/alerts/entities/alert.entity';
import { IncidentAlert } from '../../modules/incidents/entities/incident-alert.entity';
import { IncidentLog } from '../../modules/incidents/entities/incident-log.entity';
import { Incident } from '../../modules/incidents/entities/incident.entity';
import { City } from '../../modules/locations/entities/city.entity';
import { Cluster } from '../../modules/locations/entities/cluster.entity';
import { Province } from '../../modules/locations/entities/province.entity';
import { Region } from '../../modules/locations/entities/region.entity';
import { MaintenanceTask } from '../../modules/maintenance/entities/maintenance-task.entity';
import { NotificationLog } from '../../modules/notifications/entities/notification-log.entity';
import { TelemetryEvent } from '../../modules/telemetry/entities/telemetry-event.entity';
import { TowerCurrentStatus } from '../../modules/towers/entities/tower-current-status.entity';
import { TowerDevice } from '../../modules/towers/entities/tower-device.entity';
import { TowerSite } from '../../modules/towers/entities/tower-site.entity';
import { Role } from '../../modules/users/entities/role.entity';
import { User } from '../../modules/users/entities/user.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, redisConfig],
    }),
    DatabaseModule,
    TypeOrmModule.forFeature([
      Role,
      User,
      Region,
      Province,
      City,
      Cluster,
      TowerSite,
      TowerDevice,
      TelemetryEvent,
      TowerCurrentStatus,
      AlertRule,
      Alert,
      Incident,
      IncidentAlert,
      IncidentLog,
      MaintenanceTask,
      NotificationLog,
    ]),
  ],
  providers: [SeedService],
})
export class SeedModule {}
