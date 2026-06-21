import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AlertStatus, Severity } from '../../../common/enums';
import { AlertRule } from '../../alert-rules/entities/alert-rule.entity';
import { TelemetryEvent } from '../../telemetry/entities/telemetry-event.entity';
import { TowerDevice } from '../../towers/entities/tower-device.entity';
import { TowerSite } from '../../towers/entities/tower-site.entity';
import { User } from '../../users/entities/user.entity';

@Entity('alerts')
export class Alert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tower_id', type: 'uuid' })
  towerId: string;

  @ManyToOne(() => TowerSite, { nullable: false })
  @JoinColumn({ name: 'tower_id' })
  tower: TowerSite;

  @Column({ name: 'device_id', nullable: true, type: 'uuid' })
  deviceId: string | null;

  @ManyToOne(() => TowerDevice, { nullable: true })
  @JoinColumn({ name: 'device_id' })
  device: TowerDevice | null;

  @Column({ name: 'rule_id', nullable: true, type: 'uuid' })
  ruleId: string | null;

  @ManyToOne(() => AlertRule, { nullable: true })
  @JoinColumn({ name: 'rule_id' })
  rule: AlertRule | null;

  @Column({ name: 'telemetry_event_id', nullable: true, type: 'uuid' })
  telemetryEventId: string | null;

  @ManyToOne(() => TelemetryEvent, { nullable: true })
  @JoinColumn({ name: 'telemetry_event_id' })
  telemetryEvent: TelemetryEvent | null;

  @Column({ length: 80, name: 'alert_code', unique: true })
  alertCode: string;

  @Column({ length: 150 })
  title: string;

  @Column({ nullable: true, type: 'text' })
  description: string | null;

  @Column({
    enum: Severity,
    enumName: 'severity',
    type: 'enum',
  })
  severity: Severity;

  @Column({
    enum: AlertStatus,
    enumName: 'alert_status',
    type: 'enum',
  })
  status: AlertStatus;

  @Column({ name: 'triggered_at', type: 'timestamp' })
  triggeredAt: Date;

  @Column({ name: 'acknowledged_by', nullable: true, type: 'uuid' })
  acknowledgedBy: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'acknowledged_by' })
  acknowledgedByUser: User | null;

  @Column({ name: 'acknowledged_at', nullable: true, type: 'timestamp' })
  acknowledgedAt: Date | null;

  @Column({ name: 'resolved_by', nullable: true, type: 'uuid' })
  resolvedBy: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'resolved_by' })
  resolvedByUser: User | null;

  @Column({ name: 'resolved_at', nullable: true, type: 'timestamp' })
  resolvedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
