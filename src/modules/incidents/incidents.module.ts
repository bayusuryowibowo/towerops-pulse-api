import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RealtimeModule } from '../realtime/realtime.module';
import { IncidentCreationService } from './incident-creation.service';
import { IncidentAlert } from './entities/incident-alert.entity';
import { IncidentLog } from './entities/incident-log.entity';
import { Incident } from './entities/incident.entity';
import { IncidentsController } from './incidents.controller';
import { IncidentsService } from './incidents.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Incident, IncidentAlert, IncidentLog]),
    RealtimeModule,
  ],
  controllers: [IncidentsController],
  providers: [IncidentsService, IncidentCreationService],
  exports: [TypeOrmModule, IncidentsService, IncidentCreationService],
})
export class IncidentsModule {}
