import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertStatus, TowerStatus } from '../../common/enums';
import { isThresholdBreached } from '../../common/utils/threshold.util';
import { RedisService } from '../../database/redis.service';
import { AlertRule } from '../alert-rules/entities/alert-rule.entity';
import { Alert } from '../alerts/entities/alert.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { TowerCurrentStatus } from '../towers/entities/tower-current-status.entity';
import { TowerDevice } from '../towers/entities/tower-device.entity';
import { TowerSite } from '../towers/entities/tower-site.entity';
import { HeartbeatDto } from './dto/heartbeat.dto';
import { TelemetryEvent } from './entities/telemetry-event.entity';

@Injectable()
export class TelemetryService {
  constructor(
    @InjectRepository(TelemetryEvent)
    private readonly telemetryRepository: Repository<TelemetryEvent>,
    @InjectRepository(TowerSite)
    private readonly towerRepository: Repository<TowerSite>,
    @InjectRepository(TowerDevice)
    private readonly deviceRepository: Repository<TowerDevice>,
    @InjectRepository(TowerCurrentStatus)
    private readonly currentStatusRepository: Repository<TowerCurrentStatus>,
    @InjectRepository(AlertRule)
    private readonly alertRuleRepository: Repository<AlertRule>,
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    private readonly redisService: RedisService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async receiveHeartbeat(dto: HeartbeatDto) {
    const tower = await this.towerRepository.findOne({
      where: { towerCode: dto.towerCode },
    });

    if (!tower) {
      throw new NotFoundException('Tower not found');
    }

    const device = dto.deviceCode
      ? await this.deviceRepository.findOne({
          where: { deviceCode: dto.deviceCode, towerId: tower.id },
        })
      : null;

    if (dto.deviceCode && !device) {
      throw new NotFoundException('Device not found for tower');
    }

    const eventTime = new Date(dto.eventTime);
    const currentStatus = this.determineStatus(dto);
    const telemetryEvent = await this.telemetryRepository.save(
      this.telemetryRepository.create({
        batteryPercent: dto.batteryPercent ?? null,
        cpuUsagePercent: null,
        deviceId: device?.id ?? null,
        eventTime,
        eventType: 'HEARTBEAT',
        latencyMs: dto.latencyMs ?? null,
        memoryUsagePercent: null,
        packetLossPercent: dto.packetLossPercent ?? null,
        powerSource: dto.powerSource ?? null,
        rawPayload: dto.rawPayload ?? {},
        receivedAt: new Date(),
        signalStrength: dto.signalStrength ?? null,
        temperatureCelsius: dto.temperatureCelsius ?? null,
        towerId: tower.id,
      }),
    );

    const statusSnapshot = await this.upsertCurrentStatus(
      tower.id,
      telemetryEvent.id,
      currentStatus,
      eventTime,
      dto,
    );
    await this.updateTowerAndDeviceStatus(
      tower,
      device,
      currentStatus,
      eventTime,
    );

    const alerts = await this.createBreachedAlerts(
      tower,
      device,
      telemetryEvent,
      dto,
    );

    const realtimePayload = {
      currentStatus: statusSnapshot.currentStatus,
      eventId: telemetryEvent.id,
      lastHeartbeatAt: statusSnapshot.lastHeartbeatAt?.toISOString(),
      towerCode: tower.towerCode,
      towerId: tower.id,
    };

    await this.redisService
      .setJson(`tower:${tower.towerCode}:current-status`, realtimePayload)
      .catch(() => undefined);

    this.realtimeGateway.broadcastTelemetryUpdate(realtimePayload);

    for (const alert of alerts) {
      this.realtimeGateway.broadcastAlertUpdate({
        alertCode: alert.alertCode,
        alertId: alert.id,
        severity: alert.severity,
        status: alert.status,
        title: alert.title,
        towerCode: tower.towerCode,
        towerId: tower.id,
      });
    }

    return {
      alerts,
      currentStatus,
      telemetryEventId: telemetryEvent.id,
    };
  }

  private determineStatus(dto: HeartbeatDto): TowerStatus {
    const degraded =
      (dto.signalStrength !== undefined && dto.signalStrength < 40) ||
      (dto.latencyMs !== undefined && dto.latencyMs > 500) ||
      (dto.packetLossPercent !== undefined && dto.packetLossPercent > 5) ||
      (dto.batteryPercent !== undefined && dto.batteryPercent < 20);

    return degraded ? TowerStatus.DEGRADED : TowerStatus.ONLINE;
  }

  private async upsertCurrentStatus(
    towerId: string,
    telemetryEventId: string,
    currentStatus: TowerStatus,
    eventTime: Date,
    dto: HeartbeatDto,
  ): Promise<TowerCurrentStatus> {
    const existing = await this.currentStatusRepository.findOne({
      where: { towerId },
    });
    const status = existing ?? this.currentStatusRepository.create({ towerId });

    status.batteryPercent = dto.batteryPercent ?? null;
    status.currentStatus = currentStatus;
    status.lastEventId = telemetryEventId;
    status.lastHeartbeatAt = eventTime;
    status.latencyMs = dto.latencyMs ?? null;
    status.packetLossPercent = dto.packetLossPercent ?? null;
    status.powerSource = dto.powerSource ?? null;
    status.signalStrength = dto.signalStrength ?? null;

    return this.currentStatusRepository.save(status);
  }

  private async updateTowerAndDeviceStatus(
    tower: TowerSite,
    device: TowerDevice | null,
    currentStatus: TowerStatus,
    eventTime: Date,
  ): Promise<void> {
    tower.status = currentStatus;
    await this.towerRepository.save(tower);

    if (device) {
      device.lastSeenAt = eventTime;
      device.status = currentStatus;
      await this.deviceRepository.save(device);
    }
  }

  private async createBreachedAlerts(
    tower: TowerSite,
    device: TowerDevice | null,
    telemetryEvent: TelemetryEvent,
    dto: HeartbeatDto,
  ): Promise<Alert[]> {
    const activeRules = await this.alertRuleRepository.find({
      order: { ruleCode: 'ASC' },
      where: { isActive: true },
    });
    const breachedRules = activeRules.filter((rule) =>
      isThresholdBreached(
        this.getMetricValue(rule.metricName, dto),
        rule.operator,
        rule.thresholdValue,
      ),
    );

    if (breachedRules.length === 0) {
      return [];
    }

    const alerts = breachedRules.map((rule) =>
      this.alertRepository.create({
        alertCode: this.buildAlertCode(rule.ruleCode, tower.towerCode),
        description: `${rule.metricName} ${rule.operator} ${rule.thresholdValue}`,
        deviceId: device?.id ?? null,
        ruleId: rule.id,
        severity: rule.severity,
        status: AlertStatus.OPEN,
        telemetryEventId: telemetryEvent.id,
        title: rule.name,
        towerId: tower.id,
        triggeredAt: telemetryEvent.eventTime,
      }),
    );

    return this.alertRepository.save(alerts);
  }

  private getMetricValue(
    metricName: string,
    dto: HeartbeatDto,
  ): number | undefined {
    const metricMap: Record<string, number | undefined> = {
      battery_percent: dto.batteryPercent,
      latency_ms: dto.latencyMs,
      packet_loss_percent: dto.packetLossPercent,
      signal_strength: dto.signalStrength,
      temperature_celsius: dto.temperatureCelsius,
    };

    return metricMap[metricName];
  }

  private buildAlertCode(ruleCode: string, towerCode: string): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${ruleCode}-${towerCode}-${timestamp}-${suffix}`.slice(0, 80);
  }
}
