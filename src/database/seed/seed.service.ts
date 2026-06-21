import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { DeviceType, Severity, TowerStatus } from '../../common/enums';
import { AlertRule } from '../../modules/alert-rules/entities/alert-rule.entity';
import { City } from '../../modules/locations/entities/city.entity';
import { Cluster } from '../../modules/locations/entities/cluster.entity';
import { Province } from '../../modules/locations/entities/province.entity';
import { Region } from '../../modules/locations/entities/region.entity';
import { TowerDevice } from '../../modules/towers/entities/tower-device.entity';
import { TowerSite } from '../../modules/towers/entities/tower-site.entity';
import { Role } from '../../modules/users/entities/role.entity';
import { User } from '../../modules/users/entities/user.entity';

@Injectable()
export class SeedService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Region)
    private readonly regionRepository: Repository<Region>,
    @InjectRepository(Province)
    private readonly provinceRepository: Repository<Province>,
    @InjectRepository(City)
    private readonly cityRepository: Repository<City>,
    @InjectRepository(Cluster)
    private readonly clusterRepository: Repository<Cluster>,
    @InjectRepository(TowerSite)
    private readonly towerRepository: Repository<TowerSite>,
    @InjectRepository(TowerDevice)
    private readonly towerDeviceRepository: Repository<TowerDevice>,
    @InjectRepository(AlertRule)
    private readonly alertRuleRepository: Repository<AlertRule>,
  ) {}

  async run(): Promise<void> {
    const roles = await this.seedRoles();
    await this.seedAdminUser(roles.ADMIN);
    const { city, cluster } = await this.seedLocations();
    const towers = await this.seedTowers(city, cluster);
    await this.seedTowerDevices(towers);
    await this.seedAlertRules();
  }

  private async seedRoles(): Promise<Record<string, Role>> {
    const roleDefinitions = [
      ['ADMIN', 'Full system access'],
      ['NOC_OPERATOR', 'Network operations center operator'],
      ['FIELD_ENGINEER', 'Field maintenance engineer'],
      ['VIEWER', 'Read-only dashboard viewer'],
    ] as const;
    const roles: Record<string, Role> = {};

    for (const [name, description] of roleDefinitions) {
      let role = await this.roleRepository.findOne({ where: { name } });
      role =
        role ??
        this.roleRepository.create({
          name,
        });
      role.description = description;
      roles[name] = await this.roleRepository.save(role);
    }

    return roles;
  }

  private async seedAdminUser(adminRole: Role): Promise<void> {
    const email = 'admin@towerops.local';
    let admin = await this.userRepository.findOne({ where: { email } });

    admin =
      admin ??
      this.userRepository.create({
        email,
        passwordHash: await bcrypt.hash('admin123', 10),
      });
    admin.fullName = 'TowerOps Admin';
    admin.isActive = true;
    admin.lastLoginAt = null;
    admin.phoneNumber = null;
    admin.roleId = adminRole.id;

    await this.userRepository.save(admin);
  }

  private async seedLocations(): Promise<{ city: City; cluster: Cluster }> {
    let region = await this.regionRepository.findOne({
      where: { code: 'JABODETABEK' },
    });
    region =
      region ??
      this.regionRepository.create({
        code: 'JABODETABEK',
      });
    region.name = 'Jabodetabek';
    region = await this.regionRepository.save(region);

    let province = await this.provinceRepository.findOne({
      where: { code: 'DKI' },
    });
    province =
      province ??
      this.provinceRepository.create({
        code: 'DKI',
      });
    province.name = 'DKI Jakarta';
    province.regionId = region.id;
    province = await this.provinceRepository.save(province);

    let city = await this.cityRepository.findOne({
      where: { code: 'JKT-SEL' },
    });
    city =
      city ??
      this.cityRepository.create({
        code: 'JKT-SEL',
      });
    city.name = 'Jakarta Selatan';
    city.provinceId = province.id;
    city = await this.cityRepository.save(city);

    let cluster = await this.clusterRepository.findOne({
      where: { code: 'JKT-GATOT-SUBROTO' },
    });
    cluster =
      cluster ??
      this.clusterRepository.create({
        code: 'JKT-GATOT-SUBROTO',
      });
    cluster.cityId = city.id;
    cluster.name = 'Cluster Gatot Subroto';
    cluster = await this.clusterRepository.save(cluster);

    return { city, cluster };
  }

  private async seedTowers(city: City, cluster: Cluster): Promise<TowerSite[]> {
    const towers = [
      {
        address: 'Jl. Gatot Subroto Kav. 1, Jakarta Selatan',
        latitude: -6.2277,
        longitude: 106.817,
        name: 'TSEL Gatot Subroto 001',
        towerCode: 'TSEL-JKT-001',
      },
      {
        address: 'Jl. Gatot Subroto Kav. 12, Jakarta Selatan',
        latitude: -6.2291,
        longitude: 106.8212,
        name: 'TSEL Gatot Subroto 002',
        towerCode: 'TSEL-JKT-002',
      },
      {
        address: 'Jl. Gatot Subroto Kav. 24, Jakarta Selatan',
        latitude: -6.231,
        longitude: 106.8241,
        name: 'TSEL Gatot Subroto 003',
        towerCode: 'TSEL-JKT-003',
      },
    ];

    const savedTowers: TowerSite[] = [];

    for (const towerSeed of towers) {
      let tower = await this.towerRepository.findOne({
        where: { towerCode: towerSeed.towerCode },
      });
      tower =
        tower ??
        this.towerRepository.create({
          towerCode: towerSeed.towerCode,
        });
      tower.address = towerSeed.address;
      tower.cityId = city.id;
      tower.clusterId = cluster.id;
      tower.installedAt = null;
      tower.isActive = true;
      tower.latitude = towerSeed.latitude;
      tower.longitude = towerSeed.longitude;
      tower.name = towerSeed.name;
      tower.status = TowerStatus.UNKNOWN;
      tower.towerType = 'MACRO';
      tower.vendorName = 'Telkomsel Demo';

      savedTowers.push(await this.towerRepository.save(tower));
    }

    return savedTowers;
  }

  private async seedTowerDevices(towers: TowerSite[]): Promise<void> {
    const deviceSeeds = [
      {
        deviceCode: 'DEVICE-RADIO-001',
        deviceType: DeviceType.RADIO,
        model: 'RRU-5900',
        towerCode: 'TSEL-JKT-001',
      },
      {
        deviceCode: 'DEVICE-ROUTER-002',
        deviceType: DeviceType.ROUTER,
        model: 'NE-8000',
        towerCode: 'TSEL-JKT-002',
      },
      {
        deviceCode: 'DEVICE-POWER-003',
        deviceType: DeviceType.POWER_UNIT,
        model: 'PWR-48V',
        towerCode: 'TSEL-JKT-003',
      },
    ];

    for (const deviceSeed of deviceSeeds) {
      const tower = towers.find(
        (towerItem) => towerItem.towerCode === deviceSeed.towerCode,
      );

      if (!tower) {
        continue;
      }

      let device = await this.towerDeviceRepository.findOne({
        where: { deviceCode: deviceSeed.deviceCode },
      });
      device =
        device ??
        this.towerDeviceRepository.create({
          deviceCode: deviceSeed.deviceCode,
        });
      device.deviceType = deviceSeed.deviceType;
      device.firmwareVersion = '1.0.0-demo';
      device.lastSeenAt = null;
      device.model = deviceSeed.model;
      device.status = TowerStatus.UNKNOWN;
      device.towerId = tower.id;
      device.vendorName = 'Telkomsel Demo';

      await this.towerDeviceRepository.save(device);
    }
  }

  private async seedAlertRules(): Promise<void> {
    const rules = [
      {
        metricName: 'latency_ms',
        name: 'High latency detected',
        operator: '>',
        ruleCode: 'HIGH_LATENCY',
        severity: Severity.MEDIUM,
        thresholdValue: 500,
      },
      {
        metricName: 'signal_strength',
        name: 'Low signal strength detected',
        operator: '<',
        ruleCode: 'LOW_SIGNAL',
        severity: Severity.HIGH,
        thresholdValue: 40,
      },
      {
        metricName: 'battery_percent',
        name: 'Low battery detected',
        operator: '<',
        ruleCode: 'BATTERY_LOW',
        severity: Severity.HIGH,
        thresholdValue: 20,
      },
      {
        metricName: 'packet_loss_percent',
        name: 'High packet loss detected',
        operator: '>',
        ruleCode: 'PACKET_LOSS_HIGH',
        severity: Severity.HIGH,
        thresholdValue: 5,
      },
    ];

    for (const ruleSeed of rules) {
      let rule = await this.alertRuleRepository.findOne({
        where: { ruleCode: ruleSeed.ruleCode },
      });
      rule =
        rule ??
        this.alertRuleRepository.create({
          ruleCode: ruleSeed.ruleCode,
        });
      rule.durationSeconds = null;
      rule.isActive = true;
      rule.metricName = ruleSeed.metricName;
      rule.name = ruleSeed.name;
      rule.operator = ruleSeed.operator;
      rule.severity = ruleSeed.severity;
      rule.thresholdValue = ruleSeed.thresholdValue;

      await this.alertRuleRepository.save(rule);
    }
  }
}
