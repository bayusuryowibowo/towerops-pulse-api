import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import redisConfig from './config/redis.config';
import { DatabaseModule } from './database/database.module';
import { AlertRulesModule } from './modules/alert-rules/alert-rules.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { AuthModule } from './modules/auth/auth.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { HealthModule } from './modules/health/health.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { LocationsModule } from './modules/locations/locations.module';
import { MaintenanceModule } from './modules/maintenance/maintenance.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { SimulatorModule } from './modules/simulator/simulator.module';
import { TelemetryModule } from './modules/telemetry/telemetry.module';
import { TowersModule } from './modules/towers/towers.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, redisConfig],
    }),
    DatabaseModule,
    HealthModule,
    DashboardModule,
    AuthModule,
    UsersModule,
    LocationsModule,
    TowersModule,
    TelemetryModule,
    AlertRulesModule,
    AlertsModule,
    IncidentsModule,
    MaintenanceModule,
    NotificationsModule,
    SimulatorModule,
    RealtimeModule,
  ],
})
export class AppModule {}
