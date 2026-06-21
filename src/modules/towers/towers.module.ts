import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TowerCurrentStatus } from './entities/tower-current-status.entity';
import { TowerDevice } from './entities/tower-device.entity';
import { TowerSite } from './entities/tower-site.entity';
import { TowersController } from './towers.controller';
import { TowersService } from './towers.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TowerSite, TowerDevice, TowerCurrentStatus]),
  ],
  controllers: [TowersController],
  providers: [TowersService],
  exports: [TypeOrmModule, TowersService],
})
export class TowersModule {}
