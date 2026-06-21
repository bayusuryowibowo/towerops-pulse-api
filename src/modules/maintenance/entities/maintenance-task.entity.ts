import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MaintenanceTaskStatus, Severity } from '../../../common/enums';
import { Incident } from '../../incidents/entities/incident.entity';
import { TowerSite } from '../../towers/entities/tower-site.entity';
import { User } from '../../users/entities/user.entity';

@Entity('maintenance_tasks')
export class MaintenanceTask {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 80, name: 'task_code', unique: true })
  taskCode: string;

  @Column({ name: 'incident_id', type: 'uuid' })
  incidentId: string;

  @ManyToOne(() => Incident, { nullable: false })
  @JoinColumn({ name: 'incident_id' })
  incident: Incident;

  @Column({ name: 'tower_id', type: 'uuid' })
  towerId: string;

  @ManyToOne(() => TowerSite, { nullable: false })
  @JoinColumn({ name: 'tower_id' })
  tower: TowerSite;

  @Column({ name: 'assigned_to', type: 'uuid' })
  assignedTo: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'assigned_to' })
  assignedToUser: User;

  @Column({
    enum: MaintenanceTaskStatus,
    enumName: 'maintenance_task_status',
    type: 'enum',
  })
  status: MaintenanceTaskStatus;

  @Column({
    enum: Severity,
    enumName: 'severity',
    type: 'enum',
  })
  priority: Severity;

  @Column({ name: 'scheduled_at', nullable: true, type: 'timestamp' })
  scheduledAt: Date | null;

  @Column({ name: 'started_at', nullable: true, type: 'timestamp' })
  startedAt: Date | null;

  @Column({ name: 'completed_at', nullable: true, type: 'timestamp' })
  completedAt: Date | null;

  @Column({ name: 'resolution_note', nullable: true, type: 'text' })
  resolutionNote: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
