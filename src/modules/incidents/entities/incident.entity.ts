import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ImpactLevel, IncidentStatus, Severity } from '../../../common/enums';
import { City } from '../../locations/entities/city.entity';
import { Cluster } from '../../locations/entities/cluster.entity';
import { Province } from '../../locations/entities/province.entity';
import { Region } from '../../locations/entities/region.entity';
import { TowerSite } from '../../towers/entities/tower-site.entity';
import { User } from '../../users/entities/user.entity';

@Entity('incidents')
export class Incident {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 80, name: 'incident_code', unique: true })
  incidentCode: string;

  @Column({ length: 150 })
  title: string;

  @Column({ nullable: true, type: 'text' })
  description: string | null;

  @Column({ name: 'region_id', nullable: true, type: 'uuid' })
  regionId: string | null;

  @ManyToOne(() => Region, { nullable: true })
  @JoinColumn({ name: 'region_id' })
  region: Region | null;

  @Column({ name: 'province_id', nullable: true, type: 'uuid' })
  provinceId: string | null;

  @ManyToOne(() => Province, { nullable: true })
  @JoinColumn({ name: 'province_id' })
  province: Province | null;

  @Column({ name: 'city_id', nullable: true, type: 'uuid' })
  cityId: string | null;

  @ManyToOne(() => City, { nullable: true })
  @JoinColumn({ name: 'city_id' })
  city: City | null;

  @Column({ name: 'cluster_id', nullable: true, type: 'uuid' })
  clusterId: string | null;

  @ManyToOne(() => Cluster, { nullable: true })
  @JoinColumn({ name: 'cluster_id' })
  cluster: Cluster | null;

  @Column({ name: 'primary_tower_id', nullable: true, type: 'uuid' })
  primaryTowerId: string | null;

  @ManyToOne(() => TowerSite, { nullable: true })
  @JoinColumn({ name: 'primary_tower_id' })
  primaryTower: TowerSite | null;

  @Column({
    enum: Severity,
    enumName: 'severity',
    type: 'enum',
  })
  severity: Severity;

  @Column({
    enum: IncidentStatus,
    enumName: 'incident_status',
    type: 'enum',
  })
  status: IncidentStatus;

  @Column({
    enum: ImpactLevel,
    enumName: 'impact_level',
    name: 'impact_level',
    type: 'enum',
  })
  impactLevel: ImpactLevel;

  @Column({ default: 0, name: 'affected_tower_count', type: 'integer' })
  affectedTowerCount: number;

  @Column({ name: 'detected_at', type: 'timestamp' })
  detectedAt: Date;

  @Column({ name: 'acknowledged_at', nullable: true, type: 'timestamp' })
  acknowledgedAt: Date | null;

  @Column({ name: 'resolved_at', nullable: true, type: 'timestamp' })
  resolvedAt: Date | null;

  @Column({ name: 'closed_at', nullable: true, type: 'timestamp' })
  closedAt: Date | null;

  @Column({ name: 'created_by', nullable: true, type: 'uuid' })
  createdBy: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdByUser: User | null;

  @Column({ name: 'assigned_to', nullable: true, type: 'uuid' })
  assignedTo: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'assigned_to' })
  assignedToUser: User | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
