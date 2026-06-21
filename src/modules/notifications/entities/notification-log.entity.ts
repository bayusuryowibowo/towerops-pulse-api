import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { NotificationChannel, NotificationStatus } from '../../../common/enums';
import { Alert } from '../../alerts/entities/alert.entity';
import { Incident } from '../../incidents/entities/incident.entity';
import { User } from '../../users/entities/user.entity';

@Entity('notification_logs')
export class NotificationLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'incident_id', nullable: true, type: 'uuid' })
  incidentId: string | null;

  @ManyToOne(() => Incident, { nullable: true })
  @JoinColumn({ name: 'incident_id' })
  incident: Incident | null;

  @Column({ name: 'alert_id', nullable: true, type: 'uuid' })
  alertId: string | null;

  @ManyToOne(() => Alert, { nullable: true })
  @JoinColumn({ name: 'alert_id' })
  alert: Alert | null;

  @Column({ name: 'recipient_user_id', nullable: true, type: 'uuid' })
  recipientUserId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'recipient_user_id' })
  recipientUser: User | null;

  @Column({
    enum: NotificationChannel,
    enumName: 'notification_channel',
    type: 'enum',
  })
  channel: NotificationChannel;

  @Column({
    enum: NotificationStatus,
    enumName: 'notification_status',
    type: 'enum',
  })
  status: NotificationStatus;

  @Column({ nullable: true, type: 'text' })
  message: string | null;

  @Column({ name: 'sent_at', nullable: true, type: 'timestamp' })
  sentAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;
}
