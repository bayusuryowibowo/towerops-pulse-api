import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationLog } from './entities/notification-log.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(NotificationLog)
    private readonly notificationLogRepository: Repository<NotificationLog>,
  ) {}

  findRecent(): Promise<NotificationLog[]> {
    return this.notificationLogRepository.find({
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }
}
