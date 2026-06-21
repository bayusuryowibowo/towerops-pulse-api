import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertStatus } from '../../common/enums';
import { isThresholdBreached } from '../../common/utils/threshold.util';
import { AlertRule } from '../alert-rules/entities/alert-rule.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { HeartbeatDto } from '../telemetry/dto/heartbeat.dto';
import { TelemetryEvent } from '../telemetry/entities/telemetry-event.entity';
import { TowerDevice } from '../towers/entities/tower-device.entity';
import { TowerSite } from '../towers/entities/tower-site.entity';
import { Alert } from './entities/alert.entity';

export interface AlertEvaluationResult {
  createdAlerts: Alert[];
  skippedDuplicateCount: number;
}

@Injectable()
export class AlertEvaluationService {
  constructor(
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    @InjectRepository(AlertRule)
    private readonly alertRuleRepository: Repository<AlertRule>,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async evaluateAndCreate(params: {
    device: TowerDevice | null;
    dto: HeartbeatDto;
    telemetryEvent: TelemetryEvent;
    tower: TowerSite;
  }): Promise<AlertEvaluationResult> {
    const activeRules = await this.alertRuleRepository.find({
      order: { ruleCode: 'ASC' },
      where: { isActive: true },
    });
    const createdAlerts: Alert[] = [];
    let skippedDuplicateCount = 0;

    for (const rule of activeRules) {
      const breached = isThresholdBreached(
        this.getMetricValue(rule.metricName, params.dto),
        rule.operator,
        rule.thresholdValue,
      );

      if (!breached) {
        continue;
      }

      const duplicateOpenAlert = await this.alertRepository.findOne({
        where: {
          ruleId: rule.id,
          status: AlertStatus.OPEN,
          towerId: params.tower.id,
        },
      });

      if (duplicateOpenAlert) {
        skippedDuplicateCount += 1;
        continue;
      }

      const alert = await this.alertRepository.save(
        this.alertRepository.create({
          alertCode: this.buildAlertCode(),
          description: `${rule.metricName} ${rule.operator} ${rule.thresholdValue}`,
          deviceId: params.device?.id ?? null,
          ruleId: rule.id,
          severity: rule.severity,
          status: AlertStatus.OPEN,
          telemetryEventId: params.telemetryEvent.id,
          title: rule.name,
          towerId: params.tower.id,
          triggeredAt: params.telemetryEvent.eventTime,
        }),
      );

      createdAlerts.push(alert);
      this.realtimeGateway.broadcastAlertCreated({
        alertCode: alert.alertCode,
        alertId: alert.id,
        ruleCode: rule.ruleCode,
        severity: alert.severity,
        status: alert.status,
        title: alert.title,
        towerCode: params.tower.towerCode,
        towerId: params.tower.id,
      });
    }

    return {
      createdAlerts,
      skippedDuplicateCount,
    };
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

  private buildAlertCode(): string {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();

    return `ALERT-${datePart}-${randomPart}`;
  }
}
