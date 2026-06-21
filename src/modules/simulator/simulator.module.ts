import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule } from '../alert-rules/entities/alert-rule.entity';
import { TowerDevice } from '../towers/entities/tower-device.entity';
import { TowerSite } from '../towers/entities/tower-site.entity';
import { SimulatorController } from './simulator.controller';
import { SimulatorService } from './simulator.service';

@Module({
  imports: [TypeOrmModule.forFeature([TowerSite, TowerDevice, AlertRule])],
  controllers: [SimulatorController],
  providers: [SimulatorService],
})
export class SimulatorModule {}
