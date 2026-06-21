import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TowerQueryDto } from './dto/tower-query.dto';
import { TowerCurrentStatus } from './entities/tower-current-status.entity';
import { TowerDevice } from './entities/tower-device.entity';
import { TowerSite } from './entities/tower-site.entity';

@Injectable()
export class TowersService {
  constructor(
    @InjectRepository(TowerSite)
    private readonly towerRepository: Repository<TowerSite>,
    @InjectRepository(TowerDevice)
    private readonly deviceRepository: Repository<TowerDevice>,
    @InjectRepository(TowerCurrentStatus)
    private readonly currentStatusRepository: Repository<TowerCurrentStatus>,
  ) {}

  async findAll(query: TowerQueryDto) {
    const [items, total] = await this.towerRepository.findAndCount({
      order: { towerCode: 'ASC' },
      relations: { city: true, cluster: true },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });

    return {
      items,
      meta: {
        limit: query.limit,
        page: query.page,
        total,
      },
    };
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
}
