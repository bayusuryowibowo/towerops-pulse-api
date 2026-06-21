import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { IncidentActionType } from '../../../common/enums';
import { User } from '../../users/entities/user.entity';
import { Incident } from './incident.entity';

@Entity('incident_logs')
export class IncidentLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'incident_id', type: 'uuid' })
  incidentId: string;

  @ManyToOne(() => Incident, { nullable: false })
  @JoinColumn({ name: 'incident_id' })
  incident: Incident;

  @Column({ name: 'actor_id', nullable: true, type: 'uuid' })
  actorId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'actor_id' })
  actor: User | null;

  @Column({
    enum: IncidentActionType,
    enumName: 'incident_action_type',
    name: 'action_type',
    type: 'enum',
  })
  actionType: IncidentActionType;

  @Column({ type: 'text' })
  message: string;

  @Column({ nullable: true, type: 'jsonb' })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;
}
