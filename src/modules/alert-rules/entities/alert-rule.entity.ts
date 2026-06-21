import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Severity } from '../../../common/enums';

@Entity('alert_rules')
export class AlertRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 50, name: 'rule_code', unique: true })
  ruleCode: string;

  @Column({ length: 150 })
  name: string;

  @Column({ length: 80, name: 'metric_name' })
  metricName: string;

  @Column({ length: 20 })
  operator: string;

  @Column({
    name: 'threshold_value',
    nullable: true,
    precision: 12,
    scale: 2,
    type: 'numeric',
  })
  thresholdValue: number | null;

  @Column({ name: 'duration_seconds', nullable: true, type: 'integer' })
  durationSeconds: number | null;

  @Column({
    enum: Severity,
    enumName: 'severity',
    type: 'enum',
  })
  severity: Severity;

  @Column({ default: true, name: 'is_active' })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
