import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActionActorDto } from '../../common/dto/action-actor.dto';
import { AlertStatus } from '../../common/enums';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AlertQueryDto } from './dto/alert-query.dto';
import { Alert } from './entities/alert.entity';

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async findAll(query: AlertQueryDto) {
    const startedAt = Date.now();
    this.logger.log(
      `pagination:start endpoint=GET /alerts query=${JSON.stringify(query)}`,
    );
    const queryBuilder = this.alertRepository
      .createQueryBuilder('alert')
      .leftJoinAndSelect('alert.tower', 'tower')
      .leftJoinAndSelect('alert.device', 'device')
      .leftJoinAndSelect('alert.rule', 'rule')
      .orderBy('alert.triggeredAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    if (query.status) {
      queryBuilder.andWhere('alert.status = :status', {
        status: query.status,
      });
    }

    if (query.active) {
      queryBuilder.andWhere('alert.status IN (:...activeStatuses)', {
        activeStatuses: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED],
      });
    }

    if (query.severity) {
      queryBuilder.andWhere('alert.severity = :severity', {
        severity: query.severity,
      });
    }

    if (query.towerId) {
      queryBuilder.andWhere('alert.towerId = :towerId', {
        towerId: query.towerId,
      });
    }

    if (query.ruleId) {
      queryBuilder.andWhere('alert.ruleId = :ruleId', {
        ruleId: query.ruleId,
      });
    }

    if (query.search) {
      queryBuilder.andWhere(
        '(alert.alertCode ILIKE :search OR alert.title ILIKE :search OR alert.description ILIKE :search OR tower.towerCode ILIKE :search)',
        {
          search: `%${query.search}%`,
        },
      );
    }

    try {
      const itemStartedAt = Date.now();
      this.logger.log('pagination:items:start endpoint=GET /alerts');
      const items = await queryBuilder.getMany();
      this.logger.log(
        `pagination:items:done endpoint=GET /alerts itemCount=${
          items.length
        } durationMs=${Date.now() - itemStartedAt}`,
      );

      const countStartedAt = Date.now();
      this.logger.log('pagination:count:start endpoint=GET /alerts');
      const total = await queryBuilder.clone().getCount();
      this.logger.log(
        `pagination:count:done endpoint=GET /alerts total=${total} durationMs=${
          Date.now() - countStartedAt
        }`,
      );

      this.logger.log(
        `pagination:done endpoint=GET /alerts page=${query.page} limit=${
          query.limit
        } returned=${items.length} total=${total} durationMs=${
          Date.now() - startedAt
        }`,
      );

      return {
        items,
        meta: {
          limit: query.limit,
          page: query.page,
          total,
        },
      };
    } catch (error) {
      this.logger.error(
        `pagination:error endpoint=GET /alerts durationMs=${
          Date.now() - startedAt
        } message=${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  async acknowledge(id: string, dto?: ActionActorDto): Promise<Alert> {
    const alert = await this.findRequired(id);
    alert.status = AlertStatus.ACKNOWLEDGED;
    alert.acknowledgedBy = dto?.userId ?? null;
    alert.acknowledgedAt = new Date();
    const saved = await this.alertRepository.save(alert);

    this.realtimeGateway.broadcastAlertUpdate({
      alertId: saved.id,
      status: saved.status,
      title: saved.title,
    });

    return saved;
  }

  async resolve(id: string, dto?: ActionActorDto): Promise<Alert> {
    const alert = await this.findRequired(id);
    alert.status = AlertStatus.RESOLVED;
    alert.resolvedBy = dto?.userId ?? null;
    alert.resolvedAt = new Date();
    const saved = await this.alertRepository.save(alert);

    this.realtimeGateway.broadcastAlertUpdate({
      alertId: saved.id,
      status: saved.status,
      title: saved.title,
    });

    return saved;
  }

  async findOne(id: string): Promise<Alert> {
    const alert = await this.alertRepository.findOne({
      relations: {
        acknowledgedByUser: true,
        device: true,
        resolvedByUser: true,
        rule: true,
        telemetryEvent: true,
        tower: true,
      },
      where: { id },
    });

    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    return alert;
  }

  private async findRequired(id: string): Promise<Alert> {
    const alert = await this.alertRepository.findOne({ where: { id } });

    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    return alert;
  }
}
