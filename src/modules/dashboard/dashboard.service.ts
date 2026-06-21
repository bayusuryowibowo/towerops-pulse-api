import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  AlertStatus,
  IncidentStatus,
  Severity,
  TowerStatus,
} from '../../common/enums';
import { Alert } from '../alerts/entities/alert.entity';
import { Incident } from '../incidents/entities/incident.entity';
import { TowerSite } from '../towers/entities/tower-site.entity';

type StatusCounter = Record<string, number>;

@Injectable()
export class DashboardService {
  private readonly activeIncidentStatuses = [
    IncidentStatus.OPEN,
    IncidentStatus.ACKNOWLEDGED,
    IncidentStatus.ASSIGNED,
    IncidentStatus.IN_PROGRESS,
  ];

  constructor(
    @InjectRepository(TowerSite)
    private readonly towerRepository: Repository<TowerSite>,
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    @InjectRepository(Incident)
    private readonly incidentRepository: Repository<Incident>,
  ) {}

  async getSummary() {
    const [
      totalTowers,
      towerStatusCounts,
      openAlerts,
      activeIncidents,
      alertSeverityCounts,
      incidentSeverityCounts,
      liveAlertFeed,
      activeIncidentItems,
    ] = await Promise.all([
      this.towerRepository.count(),
      this.countTowersByStatus(),
      this.alertRepository.count({ where: { status: AlertStatus.OPEN } }),
      this.incidentRepository.count({
        where: { status: In(this.activeIncidentStatuses) },
      }),
      this.countAlertsBySeverity(),
      this.countIncidentsBySeverity(),
      this.findLiveAlertFeed(),
      this.findActiveIncidents(),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      kpi: {
        activeIncidents,
        degradedTowers: towerStatusCounts[TowerStatus.DEGRADED],
        offlineTowers: towerStatusCounts[TowerStatus.OFFLINE],
        onlineTowers: towerStatusCounts[TowerStatus.ONLINE],
        openAlerts,
        totalTowers,
      },
      liveAlertFeed,
      activeIncidents: activeIncidentItems.map((incident) =>
        this.withSla(incident),
      ),
      severityChart: Object.values(Severity).map((severity) => ({
        alerts: alertSeverityCounts[severity],
        incidents: incidentSeverityCounts[severity],
        severity,
      })),
      towerStatusCounts,
    };
  }

  async getRegionHealth() {
    const towers = await this.towerRepository
      .createQueryBuilder('tower')
      .leftJoinAndSelect('tower.city', 'city')
      .leftJoinAndSelect('city.province', 'province')
      .leftJoinAndSelect('province.region', 'region')
      .leftJoinAndSelect('tower.cluster', 'cluster')
      .orderBy('region.name', 'ASC')
      .addOrderBy('city.name', 'ASC')
      .addOrderBy('cluster.name', 'ASC')
      .addOrderBy('tower.towerCode', 'ASC')
      .getMany();

    const regions = new Map<string, Record<string, unknown>>();
    const cities = new Map<string, Record<string, unknown>>();
    const clusters = new Map<string, Record<string, unknown>>();

    for (const tower of towers) {
      const regionId = tower.city?.province?.region?.id ?? 'unknown-region';
      const cityId = tower.city?.id ?? 'unknown-city';
      const clusterId = tower.cluster?.id ?? 'unknown-cluster';

      this.accumulateHealth(
        regions,
        regionId,
        {
          code: tower.city?.province?.region?.code ?? 'UNKNOWN',
          id: regionId,
          name: tower.city?.province?.region?.name ?? 'Unknown Region',
          type: 'REGION',
        },
        tower.status,
      );
      this.accumulateHealth(
        cities,
        cityId,
        {
          code: tower.city?.code,
          id: cityId,
          name: tower.city?.name ?? 'Unknown City',
          regionId,
          type: 'CITY',
        },
        tower.status,
      );
      this.accumulateHealth(
        clusters,
        clusterId,
        {
          code: tower.cluster?.code,
          cityId,
          id: clusterId,
          name: tower.cluster?.name ?? 'Unknown Cluster',
          type: 'CLUSTER',
        },
        tower.status,
      );
    }

    return {
      clusters: [...clusters.values()].map((item) =>
        this.withHealthScore(item),
      ),
      cities: [...cities.values()].map((item) => this.withHealthScore(item)),
      regions: [...regions.values()].map((item) => this.withHealthScore(item)),
    };
  }

  private async countTowersByStatus(): Promise<Record<TowerStatus, number>> {
    const result = this.initialCounter(Object.values(TowerStatus));

    await Promise.all(
      Object.values(TowerStatus).map(async (status) => {
        result[status] = await this.towerRepository.count({
          where: { status },
        });
      }),
    );

    return result as Record<TowerStatus, number>;
  }

  private async countAlertsBySeverity(): Promise<Record<Severity, number>> {
    const result = this.initialCounter(Object.values(Severity));

    await Promise.all(
      Object.values(Severity).map(async (severity) => {
        result[severity] = await this.alertRepository.count({
          where: { severity },
        });
      }),
    );

    return result as Record<Severity, number>;
  }

  private async countIncidentsBySeverity(): Promise<Record<Severity, number>> {
    const result = this.initialCounter(Object.values(Severity));

    await Promise.all(
      Object.values(Severity).map(async (severity) => {
        result[severity] = await this.incidentRepository.count({
          where: { severity },
        });
      }),
    );

    return result as Record<Severity, number>;
  }

  private findLiveAlertFeed(): Promise<Alert[]> {
    return this.alertRepository.find({
      order: { triggeredAt: 'DESC' },
      relations: { rule: true, tower: true },
      take: 10,
    });
  }

  private findActiveIncidents(): Promise<Incident[]> {
    return this.incidentRepository.find({
      order: { detectedAt: 'DESC' },
      relations: { cluster: true, primaryTower: true },
      take: 10,
      where: { status: In(this.activeIncidentStatuses) },
    });
  }

  private initialCounter(keys: string[]): StatusCounter {
    return keys.reduce<StatusCounter>((result, key) => {
      result[key] = 0;
      return result;
    }, {});
  }

  private accumulateHealth(
    container: Map<string, Record<string, unknown>>,
    id: string,
    base: Record<string, unknown>,
    status: TowerStatus,
  ): void {
    const item =
      container.get(id) ??
      ({
        ...base,
        statusCounts: this.initialCounter(Object.values(TowerStatus)),
        totalTowers: 0,
      } as Record<string, unknown>);
    const statusCounts = item.statusCounts as StatusCounter;

    item.totalTowers = Number(item.totalTowers) + 1;
    statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    container.set(id, item);
  }

  private withHealthScore(item: Record<string, unknown>) {
    const totalTowers = Number(item.totalTowers);
    const statusCounts = item.statusCounts as StatusCounter;
    const healthyTowers = statusCounts[TowerStatus.ONLINE] ?? 0;
    const healthScore =
      totalTowers > 0 ? Math.round((healthyTowers / totalTowers) * 100) : 0;

    return {
      ...item,
      healthScore,
    };
  }

  private withSla(incident: Incident) {
    const now = Date.now();
    const detectedAt = incident.detectedAt.getTime();
    const stoppedAt =
      incident.resolvedAt?.getTime() ?? incident.closedAt?.getTime() ?? now;
    const elapsedSeconds = Math.max(
      0,
      Math.floor((stoppedAt - detectedAt) / 1000),
    );

    return {
      ...incident,
      sla: {
        elapsedSeconds,
        isRunning:
          incident.status !== IncidentStatus.RESOLVED &&
          incident.status !== IncidentStatus.CLOSED,
        startedAt: incident.detectedAt,
        stoppedAt: incident.resolvedAt ?? incident.closedAt ?? null,
      },
    };
  }
}
