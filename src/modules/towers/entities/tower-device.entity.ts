import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { DeviceType, TowerStatus } from '../../../common/enums';
import { TowerSite } from './tower-site.entity';

@Entity('tower_devices')
export class TowerDevice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tower_id', type: 'uuid' })
  towerId: string;

  @ManyToOne(() => TowerSite, { nullable: false })
  @JoinColumn({ name: 'tower_id' })
  tower: TowerSite;

  @Column({ length: 80, name: 'device_code', unique: true })
  deviceCode: string;

  @Column({
    enum: DeviceType,
    enumName: 'device_type',
    name: 'device_type',
    type: 'enum',
  })
  deviceType: DeviceType;

  @Column({
    length: 100,
    name: 'vendor_name',
    nullable: true,
    type: 'varchar',
  })
  vendorName: string | null;

  @Column({ length: 100, nullable: true, type: 'varchar' })
  model: string | null;

  @Column({
    length: 100,
    name: 'firmware_version',
    nullable: true,
    type: 'varchar',
  })
  firmwareVersion: string | null;

  @Column({
    enum: TowerStatus,
    enumName: 'tower_status',
    type: 'enum',
  })
  status: TowerStatus;

  @Column({ name: 'last_seen_at', nullable: true, type: 'timestamp' })
  lastSeenAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
