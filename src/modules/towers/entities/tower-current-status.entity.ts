import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PowerSource, TowerStatus } from '../../../common/enums';
import { TelemetryEvent } from '../../telemetry/entities/telemetry-event.entity';
import { TowerSite } from './tower-site.entity';

@Entity('tower_current_status')
export class TowerCurrentStatus {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tower_id', type: 'uuid', unique: true })
  towerId: string;

  @OneToOne(() => TowerSite, { nullable: false })
  @JoinColumn({ name: 'tower_id' })
  tower: TowerSite;

  @Column({
    enum: TowerStatus,
    enumName: 'tower_status',
    name: 'current_status',
    type: 'enum',
  })
  currentStatus: TowerStatus;

  @Column({ name: 'signal_strength', nullable: true, type: 'integer' })
  signalStrength: number | null;

  @Column({ name: 'latency_ms', nullable: true, type: 'integer' })
  latencyMs: number | null;

  @Column({
    name: 'packet_loss_percent',
    nullable: true,
    precision: 5,
    scale: 2,
    type: 'numeric',
  })
  packetLossPercent: number | null;

  @Column({
    name: 'battery_percent',
    nullable: true,
    precision: 5,
    scale: 2,
    type: 'numeric',
  })
  batteryPercent: number | null;

  @Column({
    enum: PowerSource,
    enumName: 'power_source',
    name: 'power_source',
    nullable: true,
    type: 'enum',
  })
  powerSource: PowerSource | null;

  @Column({ name: 'last_heartbeat_at', nullable: true, type: 'timestamp' })
  lastHeartbeatAt: Date | null;

  @Column({ name: 'last_event_id', nullable: true, type: 'uuid' })
  lastEventId: string | null;

  @OneToOne(() => TelemetryEvent, { nullable: true })
  @JoinColumn({ name: 'last_event_id' })
  lastEvent: TelemetryEvent | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
