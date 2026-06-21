import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MaintenanceTask } from './entities/maintenance-task.entity';

@Injectable()
export class MaintenanceService {
  constructor(
    @InjectRepository(MaintenanceTask)
    private readonly maintenanceTaskRepository: Repository<MaintenanceTask>,
  ) {}

  findRecent(): Promise<MaintenanceTask[]> {
    return this.maintenanceTaskRepository.find({
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }
}
