import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaintenanceTask } from './entities/maintenance-task.entity';
import { MaintenanceService } from './maintenance.service';

@Module({
  imports: [TypeOrmModule.forFeature([MaintenanceTask])],
  providers: [MaintenanceService],
  exports: [TypeOrmModule, MaintenanceService],
})
export class MaintenanceModule {}
