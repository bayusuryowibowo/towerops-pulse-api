import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RedisService } from './redis.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        autoLoadEntities: true,
        database: configService.get<string>('database.database'),
        host: configService.get<string>('database.host'),
        logging: configService.get<boolean>('database.logging'),
        password: configService.get<string>('database.password'),
        port: configService.get<number>('database.port'),
        synchronize: configService.get<boolean>('database.synchronize'),
        type: 'postgres',
        username: configService.get<string>('database.username'),
      }),
    }),
  ],
  providers: [RedisService],
  exports: [RedisService],
})
export class DatabaseModule {}
