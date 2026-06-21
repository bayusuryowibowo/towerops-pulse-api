import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RealtimeModule } from '../realtime/realtime.module';
import { TowerCurrentStatus } from './entities/tower-current-status.entity';
import { TowerDevice } from './entities/tower-device.entity';
import { TowerSite } from './entities/tower-site.entity';
import { TowerStatusService } from './tower-status.service';
import { TowersController } from './towers.controller';
import { TowersService } from './towers.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TowerSite, TowerDevice, TowerCurrentStatus]),
    RealtimeModule,
  ],
  controllers: [TowersController],
  providers: [TowersService, TowerStatusService],
  exports: [TypeOrmModule, TowersService, TowerStatusService],
})
export class TowersModule {}
