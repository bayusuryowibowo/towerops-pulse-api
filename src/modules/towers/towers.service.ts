import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AlertStatus } from '../../common/enums';
import { Alert } from '../alerts/entities/alert.entity';
import { IncidentLog } from '../incidents/entities/incident-log.entity';
import { Incident } from '../incidents/entities/incident.entity';
import { TelemetryEvent } from '../telemetry/entities/telemetry-event.entity';
import { TowerQueryDto } from './dto/tower-query.dto';
import { TowerCurrentStatus } from './entities/tower-current-status.entity';
import { TowerDevice } from './entities/tower-device.entity';
import { TowerSite } from './entities/tower-site.entity';

@Injectable()
export class TowersService {
  private readonly logger = new Logger(TowersService.name);

  constructor(
    @InjectRepository(TowerSite)
    private readonly towerRepository: Repository<TowerSite>,
    @InjectRepository(TowerDevice)
    private readonly deviceRepository: Repository<TowerDevice>,
    @InjectRepository(TowerCurrentStatus)
    private readonly currentStatusRepository: Repository<TowerCurrentStatus>,
    @InjectRepository(TelemetryEvent)
    private readonly telemetryRepository: Repository<TelemetryEvent>,
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    @InjectRepository(Incident)
    private readonly incidentRepository: Repository<Incident>,
    @InjectRepository(IncidentLog)
    private readonly incidentLogRepository: Repository<IncidentLog>,
  ) {}

  async findAll(query: TowerQueryDto) {
    const startedAt = Date.now();
    this.logger.log(
      `pagination:start endpoint=GET /towers query=${JSON.stringify(query)}`,
    );
    const queryBuilder = this.towerRepository
      .createQueryBuilder('tower')
      .leftJoinAndSelect('tower.city', 'city')
      .leftJoinAndSelect('tower.cluster', 'cluster')
      .orderBy('tower.towerCode', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    if (query.status) {
      queryBuilder.andWhere('tower.status = :status', {
        status: query.status,
      });
    }

    if (query.cityId) {
      queryBuilder.andWhere('tower.cityId = :cityId', {
        cityId: query.cityId,
      });
    }

    if (query.clusterId) {
      queryBuilder.andWhere('tower.clusterId = :clusterId', {
        clusterId: query.clusterId,
      });
    }

    if (query.search) {
      queryBuilder.andWhere(
        '(tower.towerCode ILIKE :search OR tower.name ILIKE :search OR tower.vendorName ILIKE :search OR tower.address ILIKE :search OR city.name ILIKE :search OR cluster.name ILIKE :search)',
        {
          search: `%${query.search}%`,
        },
      );
    }

    try {
      const itemStartedAt = Date.now();
      this.logger.log('pagination:items:start endpoint=GET /towers');
      const items = await queryBuilder.getMany();
      this.logger.log(
        `pagination:items:done endpoint=GET /towers itemCount=${
          items.length
        } durationMs=${Date.now() - itemStartedAt}`,
      );

      const countStartedAt = Date.now();
      this.logger.log('pagination:count:start endpoint=GET /towers');
      const total = await queryBuilder.clone().getCount();
      this.logger.log(
        `pagination:count:done endpoint=GET /towers total=${total} durationMs=${
          Date.now() - countStartedAt
        }`,
      );

      const currentStatusByTowerId = await this.getCurrentStatusByTowerId(
        items.map((tower) => tower.id),
      );

      this.logger.log(
        `pagination:done endpoint=GET /towers page=${query.page} limit=${
          query.limit
        } returned=${items.length} total=${total} durationMs=${
          Date.now() - startedAt
        }`,
      );

      return {
        items: items.map((tower) => ({
          ...tower,
          currentStatus: currentStatusByTowerId.get(tower.id) ?? null,
          lastHeartbeatAt:
            currentStatusByTowerId.get(tower.id)?.lastHeartbeatAt ?? null,
        })),
        meta: {
          limit: query.limit,
          page: query.page,
          total,
        },
      };
    } catch (error) {
      this.logger.error(
        `pagination:error endpoint=GET /towers durationMs=${
          Date.now() - startedAt
        } message=${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  async findOne(id: string) {
    const tower = await this.towerRepository.findOne({
      relations: { city: true, cluster: true },
      where: { id },
    });

    if (!tower) {
      throw new NotFoundException('Tower not found');
    }

    const [devices, currentStatus] = await Promise.all([
      this.deviceRepository.find({
        order: { deviceCode: 'ASC' },
        where: { towerId: tower.id },
      }),
      this.currentStatusRepository.findOne({ where: { towerId: tower.id } }),
    ]);

    return {
      ...tower,
      currentStatus,
      devices,
    };
  }

  async findAlerts(id: string) {
    await this.findTowerRequired(id);

    return this.alertRepository.find({
      order: { triggeredAt: 'DESC' },
      relations: { device: true, rule: true },
      where: {
        status: In([AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED]),
        towerId: id,
      },
    });
  }

  async findTimeline(id: string) {
    const tower = await this.findTowerRequired(id);
    const [telemetryEvents, alerts, incidents] = await Promise.all([
      this.telemetryRepository.find({
        order: { eventTime: 'DESC' },
        take: 50,
        where: { towerId: id },
      }),
      this.alertRepository.find({
        order: { triggeredAt: 'DESC' },
        relations: { rule: true },
        take: 50,
        where: { towerId: id },
      }),
      this.incidentRepository.find({
        order: { detectedAt: 'DESC' },
        take: 50,
        where: [
          { primaryTowerId: id },
          {
            clusterId: tower.clusterId,
          },
        ],
      }),
    ]);
    const incidentIds = incidents.map((incident) => incident.id);
    const incidentLogs =
      incidentIds.length > 0
        ? await this.incidentLogRepository.find({
            order: { createdAt: 'DESC' },
            take: 50,
            where: { incidentId: In(incidentIds) },
          })
        : [];

    return [
      ...telemetryEvents.map((event) => ({
        id: event.id,
        message: `Heartbeat received with status metrics for ${tower.towerCode}`,
        occurredAt: event.eventTime,
        sourceId: event.id,
        type: 'TELEMETRY_EVENT',
      })),
      ...alerts.map((alert) => ({
        id: alert.id,
        message: `${alert.alertCode}: ${alert.title}`,
        occurredAt: alert.triggeredAt,
        severity: alert.severity,
        sourceId: alert.id,
        status: alert.status,
        type: 'ALERT',
      })),
      ...incidents.map((incident) => ({
        id: incident.id,
        message: `${incident.incidentCode}: ${incident.title}`,
        occurredAt: incident.detectedAt,
        severity: incident.severity,
        sourceId: incident.id,
        status: incident.status,
        type: 'INCIDENT',
      })),
      ...incidentLogs.map((log) => ({
        id: log.id,
        message: log.message,
        occurredAt: log.createdAt,
        sourceId: log.id,
        type: `INCIDENT_${log.actionType}`,
      })),
    ].sort(
      (left, right) =>
        new Date(right.occurredAt).getTime() -
        new Date(left.occurredAt).getTime(),
    );
  }

  private async findTowerRequired(id: string): Promise<TowerSite> {
    const tower = await this.towerRepository.findOne({ where: { id } });

    if (!tower) {
      throw new NotFoundException('Tower not found');
    }

    return tower;
  }

  private async getCurrentStatusByTowerId(
    towerIds: string[],
  ): Promise<Map<string, TowerCurrentStatus>> {
    if (towerIds.length === 0) {
      return new Map();
    }

    const statuses = await this.currentStatusRepository.find({
      where: { towerId: In(towerIds) },
    });

    return new Map(statuses.map((status) => [status.towerId, status]));
  }
}
