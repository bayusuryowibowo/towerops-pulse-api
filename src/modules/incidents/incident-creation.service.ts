import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  ImpactLevel,
  IncidentActionType,
  IncidentStatus,
  Severity,
} from '../../common/enums';
import { Alert } from '../alerts/entities/alert.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { TowerSite } from '../towers/entities/tower-site.entity';
import { IncidentAlert } from './entities/incident-alert.entity';
import { IncidentLog } from './entities/incident-log.entity';
import { Incident } from './entities/incident.entity';

export interface IncidentCreationResult {
  alertId: string;
  created: boolean;
  incident: Incident;
}

@Injectable()
export class IncidentCreationService {
  private readonly activeStatuses = [
    IncidentStatus.OPEN,
    IncidentStatus.ACKNOWLEDGED,
    IncidentStatus.ASSIGNED,
    IncidentStatus.IN_PROGRESS,
  ];

  constructor(
    @InjectRepository(Incident)
    private readonly incidentRepository: Repository<Incident>,
    @InjectRepository(IncidentAlert)
    private readonly incidentAlertRepository: Repository<IncidentAlert>,
    @InjectRepository(IncidentLog)
    private readonly incidentLogRepository: Repository<IncidentLog>,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async createOrUpdateForAlerts(
    tower: TowerSite,
    alerts: Alert[],
  ): Promise<IncidentCreationResult[]> {
    const impactfulAlerts = alerts.filter((alert) =>
      [Severity.HIGH, Severity.CRITICAL].includes(alert.severity),
    );
    const results: IncidentCreationResult[] = [];

    for (const alert of impactfulAlerts) {
      const existingIncident = await this.findActiveIncident(tower);
      const result = existingIncident
        ? await this.linkAlertToExistingIncident(existingIncident, alert, tower)
        : await this.createIncidentForAlert(alert, tower);

      results.push(result);
    }

    return results;
  }

  private findActiveIncident(tower: TowerSite): Promise<Incident | null> {
    return this.incidentRepository.findOne({
      order: { detectedAt: 'DESC' },
      where: [
        {
          primaryTowerId: tower.id,
          status: In(this.activeStatuses),
        },
        {
          clusterId: tower.clusterId,
          status: In(this.activeStatuses),
        },
      ],
    });
  }

  private async createIncidentForAlert(
    alert: Alert,
    tower: TowerSite,
  ): Promise<IncidentCreationResult> {
    const incident = await this.incidentRepository.save(
      this.incidentRepository.create({
        affectedTowerCount: 1,
        cityId: tower.cityId,
        clusterId: tower.clusterId,
        closedAt: null,
        createdBy: null,
        description: alert.description,
        detectedAt: alert.triggeredAt,
        impactLevel: ImpactLevel.SITE,
        incidentCode: this.buildIncidentCode(),
        primaryTowerId: tower.id,
        provinceId: null,
        regionId: null,
        resolvedAt: null,
        severity: alert.severity,
        status: IncidentStatus.OPEN,
        title: `Tower issue detected - ${tower.towerCode}`,
      }),
    );

    await this.linkAlert(incident.id, alert.id);
    await this.createLog(
      incident.id,
      IncidentActionType.CREATED,
      `Incident created from alert ${alert.alertCode} on tower ${tower.towerCode}`,
      {
        alertCode: alert.alertCode,
        alertId: alert.id,
        towerCode: tower.towerCode,
        towerId: tower.id,
      },
    );
    this.realtimeGateway.broadcastIncidentCreated(
      this.toRealtimePayload(incident, tower, alert),
    );

    return {
      alertId: alert.id,
      created: true,
      incident,
    };
  }

  private async linkAlertToExistingIncident(
    incident: Incident,
    alert: Alert,
    tower: TowerSite,
  ): Promise<IncidentCreationResult> {
    await this.linkAlert(incident.id, alert.id);
    await this.createLog(
      incident.id,
      IncidentActionType.COMMENTED,
      `Alert ${alert.alertCode} linked to active incident ${incident.incidentCode}`,
      {
        alertCode: alert.alertCode,
        alertId: alert.id,
        towerCode: tower.towerCode,
        towerId: tower.id,
      },
    );
    this.realtimeGateway.broadcastIncidentUpdate(
      this.toRealtimePayload(incident, tower, alert),
    );

    return {
      alertId: alert.id,
      created: false,
      incident,
    };
  }

  private async linkAlert(incidentId: string, alertId: string): Promise<void> {
    const existing = await this.incidentAlertRepository.findOne({
      where: { alertId, incidentId },
    });

    if (existing) {
      return;
    }

    await this.incidentAlertRepository.save(
      this.incidentAlertRepository.create({
        alertId,
        incidentId,
      }),
    );
  }

  private async createLog(
    incidentId: string,
    actionType: IncidentActionType,
    message: string,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    await this.incidentLogRepository.save(
      this.incidentLogRepository.create({
        actionType,
        actorId: null,
        incidentId,
        message,
        metadata,
      }),
    );
  }

  private toRealtimePayload(
    incident: Incident,
    tower: TowerSite,
    alert: Alert,
  ): Record<string, unknown> {
    return {
      alertCode: alert.alertCode,
      alertId: alert.id,
      incidentCode: incident.incidentCode,
      incidentId: incident.id,
      severity: incident.severity,
      status: incident.status,
      title: incident.title,
      towerCode: tower.towerCode,
      towerId: tower.id,
    };
  }

  private buildIncidentCode(): string {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();

    return `INC-${datePart}-${randomPart}`;
  }
}
