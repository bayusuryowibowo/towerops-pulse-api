import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PowerSource } from '../../common/enums';
import { AlertRule } from '../alert-rules/entities/alert-rule.entity';
import { TowerDevice } from '../towers/entities/tower-device.entity';
import { TowerSite } from '../towers/entities/tower-site.entity';

@Injectable()
export class SimulatorService {
  constructor(
    @InjectRepository(TowerSite)
    private readonly towerRepository: Repository<TowerSite>,
    @InjectRepository(TowerDevice)
    private readonly deviceRepository: Repository<TowerDevice>,
    @InjectRepository(AlertRule)
    private readonly alertRuleRepository: Repository<AlertRule>,
  ) {}

  async getOptions() {
    const [towers, devices, alertRules] = await Promise.all([
      this.towerRepository.find({
        order: { towerCode: 'ASC' },
        relations: { city: true, cluster: true },
      }),
      this.deviceRepository.find({
        order: { deviceCode: 'ASC' },
        relations: { tower: true },
      }),
      this.alertRuleRepository.find({
        order: { ruleCode: 'ASC' },
        where: { isActive: true },
      }),
    ]);

    return {
      alertRules,
      devices: devices.map((device) => ({
        deviceCode: device.deviceCode,
        deviceType: device.deviceType,
        id: device.id,
        towerCode: device.tower?.towerCode,
        towerId: device.towerId,
      })),
      powerSources: Object.values(PowerSource),
      presets: [
        {
          name: 'Healthy heartbeat',
          payload: {
            batteryPercent: 92,
            latencyMs: 90,
            packetLossPercent: 0.2,
            powerSource: PowerSource.PLN,
            rawPayload: {
              preset: 'healthy',
            },
            signalStrength: 88,
            temperatureCelsius: 31.5,
          },
        },
        {
          name: 'Degraded multi-metric',
          payload: {
            batteryPercent: 15,
            latencyMs: 800,
            packetLossPercent: 8.5,
            powerSource: PowerSource.BATTERY,
            rawPayload: {
              preset: 'degraded',
            },
            signalStrength: 25,
            temperatureCelsius: 38.5,
          },
        },
        {
          name: 'High latency only',
          payload: {
            batteryPercent: 80,
            latencyMs: 900,
            packetLossPercent: 0.5,
            powerSource: PowerSource.PLN,
            rawPayload: {
              preset: 'high-latency',
            },
            signalStrength: 76,
            temperatureCelsius: 33,
          },
        },
      ],
      towers: towers.map((tower) => ({
        cityName: tower.city?.name,
        clusterName: tower.cluster?.name,
        id: tower.id,
        name: tower.name,
        status: tower.status,
        towerCode: tower.towerCode,
      })),
    };
  }
}
