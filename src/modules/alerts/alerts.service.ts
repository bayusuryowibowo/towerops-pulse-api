import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActionActorDto } from '../../common/dto/action-actor.dto';
import { AlertStatus } from '../../common/enums';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { Alert } from './entities/alert.entity';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  findAll(): Promise<Alert[]> {
    return this.alertRepository.find({
      order: { triggeredAt: 'DESC' },
      relations: { device: true, rule: true, tower: true },
      take: 100,
    });
  }

  async acknowledge(id: string, dto?: ActionActorDto): Promise<Alert> {
    const alert = await this.findRequired(id);
    alert.status = AlertStatus.ACKNOWLEDGED;
    alert.acknowledgedBy = dto?.userId ?? null;
    alert.acknowledgedAt = new Date();
    const saved = await this.alertRepository.save(alert);

    this.realtimeGateway.broadcastAlertUpdate({
      alertId: saved.id,
      status: saved.status,
      title: saved.title,
    });

    return saved;
  }

  async resolve(id: string, dto?: ActionActorDto): Promise<Alert> {
    const alert = await this.findRequired(id);
    alert.status = AlertStatus.RESOLVED;
    alert.resolvedBy = dto?.userId ?? null;
    alert.resolvedAt = new Date();
    const saved = await this.alertRepository.save(alert);

    this.realtimeGateway.broadcastAlertUpdate({
      alertId: saved.id,
      status: saved.status,
      title: saved.title,
    });

    return saved;
  }

  private async findRequired(id: string): Promise<Alert> {
    const alert = await this.alertRepository.findOne({ where: { id } });

    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    return alert;
  }
}
