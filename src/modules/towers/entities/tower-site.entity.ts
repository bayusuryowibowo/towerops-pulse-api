import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TowerStatus } from '../../../common/enums';
import { City } from '../../locations/entities/city.entity';
import { Cluster } from '../../locations/entities/cluster.entity';

@Entity('tower_sites')
export class TowerSite {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 50, name: 'tower_code', unique: true })
  towerCode: string;

  @Column({ length: 150 })
  name: string;

  @Column({ name: 'cluster_id', type: 'uuid' })
  clusterId: string;

  @ManyToOne(() => Cluster, { nullable: false })
  @JoinColumn({ name: 'cluster_id' })
  cluster: Cluster;

  @Column({ name: 'city_id', type: 'uuid' })
  cityId: string;

  @ManyToOne(() => City, { nullable: false })
  @JoinColumn({ name: 'city_id' })
  city: City;

  @Column({ nullable: true, type: 'text' })
  address: string | null;

  @Column({
    name: 'latitude',
    nullable: true,
    precision: 10,
    scale: 7,
    type: 'numeric',
  })
  latitude: number | null;

  @Column({
    name: 'longitude',
    nullable: true,
    precision: 10,
    scale: 7,
    type: 'numeric',
  })
  longitude: number | null;

  @Column({ length: 50, name: 'tower_type' })
  towerType: string;

  @Column({
    length: 100,
    name: 'vendor_name',
    nullable: true,
    type: 'varchar',
  })
  vendorName: string | null;

  @Column({
    enum: TowerStatus,
    enumName: 'tower_status',
    type: 'enum',
  })
  status: TowerStatus;

  @Column({ default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ name: 'installed_at', nullable: true, type: 'date' })
  installedAt: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
