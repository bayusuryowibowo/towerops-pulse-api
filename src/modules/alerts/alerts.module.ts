import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RealtimeModule } from '../realtime/realtime.module';
import { Alert } from './entities/alert.entity';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';

@Module({
  imports: [TypeOrmModule.forFeature([Alert]), RealtimeModule],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [TypeOrmModule, AlertsService],
})
export class AlertsModule {}
