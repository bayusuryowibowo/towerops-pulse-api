import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActionActorDto } from '../../common/dto/action-actor.dto';
import { IncidentActionType, IncidentStatus } from '../../common/enums';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { IncidentQueryDto } from './dto/incident-query.dto';
import { IncidentLog } from './entities/incident-log.entity';
import { Incident } from './entities/incident.entity';

@Injectable()
export class IncidentsService {
  private readonly logger = new Logger(IncidentsService.name);

  constructor(
    @InjectRepository(Incident)
    private readonly incidentRepository: Repository<Incident>,
    @InjectRepository(IncidentLog)
    private readonly incidentLogRepository: Repository<IncidentLog>,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async findAll(query: IncidentQueryDto) {
    const startedAt = Date.now();
    this.logger.log(
      `pagination:start endpoint=GET /incidents query=${JSON.stringify(query)}`,
    );
    const queryBuilder = this.incidentRepository
      .createQueryBuilder('incident')
      .leftJoinAndSelect('incident.primaryTower', 'primaryTower')
      .leftJoinAndSelect('incident.cluster', 'cluster')
      .leftJoinAndSelect('incident.city', 'city')
      .leftJoinAndSelect('incident.province', 'province')
      .leftJoinAndSelect('incident.region', 'region')
      .leftJoinAndSelect('incident.assignedToUser', 'assignedToUser')
      .orderBy('incident.detectedAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    if (query.status) {
      queryBuilder.andWhere('incident.status = :status', {
        status: query.status,
      });
    }

    if (query.active) {
      queryBuilder.andWhere('incident.status IN (:...activeStatuses)', {
        activeStatuses: [
          IncidentStatus.OPEN,
          IncidentStatus.ACKNOWLEDGED,
          IncidentStatus.ASSIGNED,
          IncidentStatus.IN_PROGRESS,
        ],
      });
    }

    if (query.severity) {
      queryBuilder.andWhere('incident.severity = :severity', {
        severity: query.severity,
      });
    }

    if (query.impactLevel) {
      queryBuilder.andWhere('incident.impactLevel = :impactLevel', {
        impactLevel: query.impactLevel,
      });
    }

    if (query.towerId) {
      queryBuilder.andWhere('incident.primaryTowerId = :towerId', {
        towerId: query.towerId,
      });
    }

    if (query.clusterId) {
      queryBuilder.andWhere('incident.clusterId = :clusterId', {
        clusterId: query.clusterId,
      });
    }

    if (query.search) {
      queryBuilder.andWhere(
        '(incident.incidentCode ILIKE :search OR incident.title ILIKE :search OR incident.description ILIKE :search OR primaryTower.towerCode ILIKE :search)',
        {
          search: `%${query.search}%`,
        },
      );
    }

    try {
      const itemStartedAt = Date.now();
      this.logger.log('pagination:items:start endpoint=GET /incidents');
      const items = await queryBuilder.getMany();
      this.logger.log(
        `pagination:items:done endpoint=GET /incidents itemCount=${
          items.length
        } durationMs=${Date.now() - itemStartedAt}`,
      );

      const countStartedAt = Date.now();
      this.logger.log('pagination:count:start endpoint=GET /incidents');
      const total = await queryBuilder.clone().getCount();
      this.logger.log(
        `pagination:count:done endpoint=GET /incidents total=${total} durationMs=${
          Date.now() - countStartedAt
        }`,
      );

      this.logger.log(
        `pagination:done endpoint=GET /incidents page=${query.page} limit=${
          query.limit
        } returned=${items.length} total=${total} durationMs=${
          Date.now() - startedAt
        }`,
      );

      return {
        items: items.map((incident) => this.withSla(incident)),
        meta: {
          limit: query.limit,
          page: query.page,
          total,
        },
      };
    } catch (error) {
      this.logger.error(
        `pagination:error endpoint=GET /incidents durationMs=${
          Date.now() - startedAt
        } message=${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  async findOne(id: string) {
    const incident = await this.incidentRepository.findOne({
      relations: {
        assignedToUser: true,
        city: true,
        cluster: true,
        primaryTower: true,
        province: true,
        region: true,
      },
      where: { id },
    });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    const logs = await this.findLogs(id);

    return {
      ...this.withSla(incident),
      logs,
    };
  }

  async acknowledge(id: string, dto?: ActionActorDto): Promise<Incident> {
    const incident = await this.findRequired(id);
    incident.status = IncidentStatus.ACKNOWLEDGED;
    incident.acknowledgedAt = new Date();
    const saved = await this.incidentRepository.save(incident);

    await this.createLog(
      saved.id,
      IncidentActionType.ACKNOWLEDGED,
      'Incident acknowledged',
      dto?.userId ?? null,
    );
    this.realtimeGateway.broadcastIncidentUpdate({
      incidentId: saved.id,
      status: saved.status,
      title: saved.title,
    });

    return saved;
  }

  async resolve(id: string, dto?: ActionActorDto): Promise<Incident> {
    const incident = await this.findRequired(id);
    incident.status = IncidentStatus.RESOLVED;
    incident.resolvedAt = new Date();
    const saved = await this.incidentRepository.save(incident);

    await this.createLog(
      saved.id,
      IncidentActionType.RESOLVED,
      'Incident resolved',
      dto?.userId ?? null,
    );
    this.realtimeGateway.broadcastIncidentUpdate({
      incidentId: saved.id,
      status: saved.status,
      title: saved.title,
    });

    return saved;
  }

  async findLogs(id: string): Promise<IncidentLog[]> {
    await this.findRequired(id);

    return this.incidentLogRepository.find({
      order: { createdAt: 'ASC' },
      relations: { actor: true },
      where: { incidentId: id },
    });
  }

  private async findRequired(id: string): Promise<Incident> {
    const incident = await this.incidentRepository.findOne({ where: { id } });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    return incident;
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

  private async createLog(
    incidentId: string,
    actionType: IncidentActionType,
    message: string,
    actorId: string | null,
  ): Promise<IncidentLog> {
    return this.incidentLogRepository.save(
      this.incidentLogRepository.create({
        actionType,
        actorId,
        incidentId,
        message,
        metadata: null,
      }),
    );
  }
}
