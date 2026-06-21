import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule } from './entities/alert-rule.entity';
import { AlertRulesService } from './alert-rules.service';

@Module({
  imports: [TypeOrmModule.forFeature([AlertRule])],
  providers: [AlertRulesService],
  exports: [TypeOrmModule, AlertRulesService],
})
export class AlertRulesModule {}
