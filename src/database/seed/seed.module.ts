import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import appConfig from '../../config/app.config';
import databaseConfig from '../../config/database.config';
import redisConfig from '../../config/redis.config';
import { DatabaseModule } from '../database.module';
import { AlertRule } from '../../modules/alert-rules/entities/alert-rule.entity';
import { City } from '../../modules/locations/entities/city.entity';
import { Cluster } from '../../modules/locations/entities/cluster.entity';
import { Province } from '../../modules/locations/entities/province.entity';
import { Region } from '../../modules/locations/entities/region.entity';
import { TowerSite } from '../../modules/towers/entities/tower-site.entity';
import { Role } from '../../modules/users/entities/role.entity';
import { User } from '../../modules/users/entities/user.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, redisConfig],
    }),
    DatabaseModule,
    TypeOrmModule.forFeature([
      Role,
      User,
      Region,
      Province,
      City,
      Cluster,
      TowerSite,
      AlertRule,
    ]),
  ],
  providers: [SeedService],
})
export class SeedModule {}
