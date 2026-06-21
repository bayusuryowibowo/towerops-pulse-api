import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { City } from './entities/city.entity';
import { Cluster } from './entities/cluster.entity';
import { Province } from './entities/province.entity';
import { Region } from './entities/region.entity';

@Injectable()
export class LocationsService {
  constructor(
    @InjectRepository(Region)
    private readonly regionRepository: Repository<Region>,
    @InjectRepository(Province)
    private readonly provinceRepository: Repository<Province>,
    @InjectRepository(City)
    private readonly cityRepository: Repository<City>,
    @InjectRepository(Cluster)
    private readonly clusterRepository: Repository<Cluster>,
  ) {}

  findClusters(): Promise<Cluster[]> {
    return this.clusterRepository.find({
      order: { name: 'ASC' },
      relations: { city: true },
    });
  }
}
