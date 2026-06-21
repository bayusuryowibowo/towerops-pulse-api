import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule } from '../alert-rules/entities/alert-rule.entity';
import { RealtimeModule } from '../realtime/realtime.module';
import { AlertEvaluationService } from './alert-evaluation.service';
import { Alert } from './entities/alert.entity';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';

@Module({
  imports: [TypeOrmModule.forFeature([Alert, AlertRule]), RealtimeModule],
  controllers: [AlertsController],
  providers: [AlertsService, AlertEvaluationService],
  exports: [TypeOrmModule, AlertsService, AlertEvaluationService],
})
export class AlertsModule {}
