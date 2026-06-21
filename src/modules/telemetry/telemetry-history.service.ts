import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TelemetryQueryDto } from './dto/telemetry-query.dto';
import { TelemetryEvent } from './entities/telemetry-event.entity';

@Injectable()
export class TelemetryHistoryService {
  private readonly logger = new Logger(TelemetryHistoryService.name);

  constructor(
    @InjectRepository(TelemetryEvent)
    private readonly telemetryRepository: Repository<TelemetryEvent>,
  ) {}

  async findAll(query: TelemetryQueryDto) {
    const startedAt = Date.now();
    this.logger.log(
      `pagination:start endpoint=GET /telemetry query=${JSON.stringify(query)}`,
    );
    const queryBuilder = this.telemetryRepository
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.tower', 'tower')
      .leftJoinAndSelect('event.device', 'device')
      .orderBy('event.eventTime', 'DESC')
      .take(query.limit);

    if (query.towerId) {
      queryBuilder.andWhere('event.towerId = :towerId', {
        towerId: query.towerId,
      });
    }

    if (query.towerCode) {
      queryBuilder.andWhere('tower.towerCode = :towerCode', {
        towerCode: query.towerCode,
      });
    }

    if (query.deviceId) {
      queryBuilder.andWhere('event.deviceId = :deviceId', {
        deviceId: query.deviceId,
      });
    }

    if (query.deviceCode) {
      queryBuilder.andWhere('device.deviceCode = :deviceCode', {
        deviceCode: query.deviceCode,
      });
    }

    if (query.from) {
      queryBuilder.andWhere('event.eventTime >= :from', {
        from: new Date(query.from),
      });
    }

    if (query.to) {
      queryBuilder.andWhere('event.eventTime <= :to', {
        to: new Date(query.to),
      });
    }

    try {
      const itemStartedAt = Date.now();
      this.logger.log('pagination:items:start endpoint=GET /telemetry');
      const items = await queryBuilder.getMany();
      this.logger.log(
        `pagination:items:done endpoint=GET /telemetry itemCount=${
          items.length
        } durationMs=${Date.now() - itemStartedAt}`,
      );
      const series = [...items]
        .sort(
          (left, right) => left.eventTime.getTime() - right.eventTime.getTime(),
        )
        .map((event) => ({
          batteryPercent: event.batteryPercent,
          eventTime: event.eventTime,
          latencyMs: event.latencyMs,
          packetLossPercent: event.packetLossPercent,
          powerSource: event.powerSource,
          signalStrength: event.signalStrength,
          temperatureCelsius: event.temperatureCelsius,
        }));

      this.logger.log(
        `pagination:done endpoint=GET /telemetry limit=${query.limit} returned=${
          items.length
        } durationMs=${Date.now() - startedAt}`,
      );

      return {
        items,
        meta: {
          limit: query.limit,
          total: items.length,
        },
        series,
      };
    } catch (error) {
      this.logger.error(
        `pagination:error endpoint=GET /telemetry durationMs=${
          Date.now() - startedAt
        } message=${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }
}
