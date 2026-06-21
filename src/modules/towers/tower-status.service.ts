import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TowerStatus } from '../../common/enums';
import { RedisService } from '../../database/redis.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { HeartbeatDto } from '../telemetry/dto/heartbeat.dto';
import { TelemetryEvent } from '../telemetry/entities/telemetry-event.entity';
import { TowerCurrentStatus } from './entities/tower-current-status.entity';
import { TowerDevice } from './entities/tower-device.entity';
import { TowerSite } from './entities/tower-site.entity';

@Injectable()
export class TowerStatusService {
  constructor(
    @InjectRepository(TowerSite)
    private readonly towerRepository: Repository<TowerSite>,
    @InjectRepository(TowerDevice)
    private readonly deviceRepository: Repository<TowerDevice>,
    @InjectRepository(TowerCurrentStatus)
    private readonly currentStatusRepository: Repository<TowerCurrentStatus>,
    private readonly redisService: RedisService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  determineStatus(dto: HeartbeatDto): TowerStatus {
    const degraded =
      (dto.signalStrength !== undefined && dto.signalStrength < 40) ||
      (dto.latencyMs !== undefined && dto.latencyMs > 500) ||
      (dto.packetLossPercent !== undefined && dto.packetLossPercent > 5) ||
      (dto.batteryPercent !== undefined && dto.batteryPercent < 20);

    return degraded ? TowerStatus.DEGRADED : TowerStatus.ONLINE;
  }

  async applyHeartbeat(params: {
    currentStatus: TowerStatus;
    device: TowerDevice | null;
    dto: HeartbeatDto;
    eventTime: Date;
    telemetryEvent: TelemetryEvent;
    tower: TowerSite;
  }): Promise<TowerCurrentStatus> {
    const statusSnapshot = await this.upsertCurrentStatus(params);
    await this.updateTowerAndDeviceStatus(params);
    await this.cacheAndBroadcastStatus(params.tower, statusSnapshot);

    return statusSnapshot;
  }

  private async upsertCurrentStatus(params: {
    currentStatus: TowerStatus;
    dto: HeartbeatDto;
    eventTime: Date;
    telemetryEvent: TelemetryEvent;
    tower: TowerSite;
  }): Promise<TowerCurrentStatus> {
    const existing = await this.currentStatusRepository.findOne({
      where: { towerId: params.tower.id },
    });
    const status =
      existing ??
      this.currentStatusRepository.create({
        towerId: params.tower.id,
      });

    status.batteryPercent = params.dto.batteryPercent ?? null;
    status.currentStatus = params.currentStatus;
    status.lastEventId = params.telemetryEvent.id;
    status.lastHeartbeatAt = params.eventTime;
    status.latencyMs = params.dto.latencyMs ?? null;
    status.packetLossPercent = params.dto.packetLossPercent ?? null;
    status.powerSource = params.dto.powerSource ?? null;
    status.signalStrength = params.dto.signalStrength ?? null;

    return this.currentStatusRepository.save(status);
  }

  private async updateTowerAndDeviceStatus(params: {
    currentStatus: TowerStatus;
    device: TowerDevice | null;
    eventTime: Date;
    tower: TowerSite;
  }): Promise<void> {
    params.tower.status = params.currentStatus;
    await this.towerRepository.save(params.tower);

    if (params.device) {
      params.device.lastSeenAt = params.eventTime;
      params.device.status = params.currentStatus;
      await this.deviceRepository.save(params.device);
    }
  }

  private async cacheAndBroadcastStatus(
    tower: TowerSite,
    statusSnapshot: TowerCurrentStatus,
  ): Promise<void> {
    const payload = {
      currentStatus: statusSnapshot.currentStatus,
      lastEventId: statusSnapshot.lastEventId,
      lastHeartbeatAt: statusSnapshot.lastHeartbeatAt?.toISOString(),
      towerCode: tower.towerCode,
      towerId: tower.id,
    };

    await this.redisService
      .setJson(`tower:${tower.towerCode}:current-status`, payload)
      .catch(() => undefined);

    this.realtimeGateway.broadcastTowerStatusUpdated(payload);
  }
}
