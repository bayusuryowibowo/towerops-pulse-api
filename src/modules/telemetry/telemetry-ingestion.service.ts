import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertEvaluationService } from '../alerts/alert-evaluation.service';
import { IncidentCreationService } from '../incidents/incident-creation.service';
import { TowerDevice } from '../towers/entities/tower-device.entity';
import { TowerSite } from '../towers/entities/tower-site.entity';
import { TowerStatusService } from '../towers/tower-status.service';
import { HeartbeatDto } from './dto/heartbeat.dto';
import { TelemetryEvent } from './entities/telemetry-event.entity';

@Injectable()
export class TelemetryIngestionService {
  constructor(
    @InjectRepository(TelemetryEvent)
    private readonly telemetryRepository: Repository<TelemetryEvent>,
    @InjectRepository(TowerSite)
    private readonly towerRepository: Repository<TowerSite>,
    @InjectRepository(TowerDevice)
    private readonly deviceRepository: Repository<TowerDevice>,
    private readonly towerStatusService: TowerStatusService,
    private readonly alertEvaluationService: AlertEvaluationService,
    private readonly incidentCreationService: IncidentCreationService,
  ) {}

  async receiveHeartbeat(dto: HeartbeatDto) {
    const tower = await this.findTower(dto.towerCode);
    const device = await this.findDevice(tower.id, dto.deviceCode);
    const eventTime = dto.eventTime ? new Date(dto.eventTime) : new Date();
    const currentStatus = this.towerStatusService.determineStatus(dto);
    const telemetryEvent = await this.saveTelemetryEvent(
      tower,
      device,
      dto,
      eventTime,
    );
    const statusSnapshot = await this.towerStatusService.applyHeartbeat({
      currentStatus,
      device,
      dto,
      eventTime,
      telemetryEvent,
      tower,
    });
    const alertEvaluation = await this.alertEvaluationService.evaluateAndCreate(
      {
        device,
        dto,
        telemetryEvent,
        tower,
      },
    );
    const incidentResults =
      await this.incidentCreationService.createOrUpdateForAlerts(
        tower,
        alertEvaluation.createdAlerts,
      );

    return {
      alerts: alertEvaluation.createdAlerts.map((alert) => ({
        alertCode: alert.alertCode,
        id: alert.id,
        severity: alert.severity,
        status: alert.status,
        title: alert.title,
      })),
      currentStatus: {
        batteryPercent: statusSnapshot.batteryPercent,
        currentStatus: statusSnapshot.currentStatus,
        id: statusSnapshot.id,
        lastHeartbeatAt: statusSnapshot.lastHeartbeatAt,
        latencyMs: statusSnapshot.latencyMs,
        packetLossPercent: statusSnapshot.packetLossPercent,
        powerSource: statusSnapshot.powerSource,
        signalStrength: statusSnapshot.signalStrength,
      },
      incidents: incidentResults.map((result) => ({
        alertId: result.alertId,
        created: result.created,
        id: result.incident.id,
        incidentCode: result.incident.incidentCode,
        status: result.incident.status,
        title: result.incident.title,
      })),
      skippedDuplicateAlertCount: alertEvaluation.skippedDuplicateCount,
      telemetryEvent: {
        eventTime: telemetryEvent.eventTime,
        id: telemetryEvent.id,
        receivedAt: telemetryEvent.receivedAt,
      },
      tower: {
        currentStatus,
        id: tower.id,
        towerCode: tower.towerCode,
      },
    };
  }

  private async findTower(towerCode: string): Promise<TowerSite> {
    const tower = await this.towerRepository.findOne({
      where: { towerCode },
    });

    if (!tower) {
      throw new NotFoundException('Tower not found');
    }

    return tower;
  }

  private async findDevice(
    towerId: string,
    deviceCode?: string,
  ): Promise<TowerDevice | null> {
    if (!deviceCode) {
      return null;
    }

    const device = await this.deviceRepository.findOne({
      where: { deviceCode, towerId },
    });

    if (!device) {
      throw new NotFoundException('Device not found for tower');
    }

    return device;
  }

  private saveTelemetryEvent(
    tower: TowerSite,
    device: TowerDevice | null,
    dto: HeartbeatDto,
    eventTime: Date,
  ): Promise<TelemetryEvent> {
    return this.telemetryRepository.save(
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
  }
}
