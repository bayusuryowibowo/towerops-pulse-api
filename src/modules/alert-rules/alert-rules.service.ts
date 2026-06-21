import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertRule } from './entities/alert-rule.entity';

@Injectable()
export class AlertRulesService {
  constructor(
    @InjectRepository(AlertRule)
    private readonly alertRuleRepository: Repository<AlertRule>,
  ) {}

  findActive(): Promise<AlertRule[]> {
    return this.alertRuleRepository.find({
      order: { ruleCode: 'ASC' },
      where: { isActive: true },
    });
  }
}
