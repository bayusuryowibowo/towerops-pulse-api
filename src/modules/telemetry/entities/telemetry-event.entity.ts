import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PowerSource } from '../../../common/enums';
import { TowerDevice } from '../../towers/entities/tower-device.entity';
import { TowerSite } from '../../towers/entities/tower-site.entity';

@Entity('telemetry_events')
export class TelemetryEvent {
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

  @Column({ length: 50, name: 'event_type' })
  eventType: string;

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
    name: 'cpu_usage_percent',
    nullable: true,
    precision: 5,
    scale: 2,
    type: 'numeric',
  })
  cpuUsagePercent: number | null;

  @Column({
    name: 'memory_usage_percent',
    nullable: true,
    precision: 5,
    scale: 2,
    type: 'numeric',
  })
  memoryUsagePercent: number | null;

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

  @Column({
    name: 'temperature_celsius',
    nullable: true,
    precision: 5,
    scale: 2,
    type: 'numeric',
  })
  temperatureCelsius: number | null;

  @Column({ name: 'raw_payload', type: 'jsonb' })
  rawPayload: Record<string, unknown>;

  @Column({ name: 'received_at', type: 'timestamp' })
  receivedAt: Date;

  @Column({ name: 'event_time', type: 'timestamp' })
  eventTime: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;
}
