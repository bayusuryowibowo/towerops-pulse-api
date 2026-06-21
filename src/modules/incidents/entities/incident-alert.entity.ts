import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Alert } from '../../alerts/entities/alert.entity';
import { Incident } from './incident.entity';

@Entity('incident_alerts')
@Unique('UQ_incident_alerts_incident_alert', ['incidentId', 'alertId'])
export class IncidentAlert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'incident_id', type: 'uuid' })
  incidentId: string;

  @ManyToOne(() => Incident, { nullable: false })
  @JoinColumn({ name: 'incident_id' })
  incident: Incident;

  @Column({ name: 'alert_id', type: 'uuid' })
  alertId: string;

  @ManyToOne(() => Alert, { nullable: false })
  @JoinColumn({ name: 'alert_id' })
  alert: Alert;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;
}
