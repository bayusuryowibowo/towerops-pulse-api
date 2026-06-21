import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActionActorDto } from '../../common/dto/action-actor.dto';
import { IncidentActionType, IncidentStatus } from '../../common/enums';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { IncidentLog } from './entities/incident-log.entity';
import { Incident } from './entities/incident.entity';

@Injectable()
export class IncidentsService {
  constructor(
    @InjectRepository(Incident)
    private readonly incidentRepository: Repository<Incident>,
    @InjectRepository(IncidentLog)
    private readonly incidentLogRepository: Repository<IncidentLog>,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  findAll(): Promise<Incident[]> {
    return this.incidentRepository.find({
      order: { detectedAt: 'DESC' },
      relations: {
        assignedToUser: true,
        city: true,
        cluster: true,
        primaryTower: true,
        province: true,
        region: true,
      },
      take: 100,
    });
  }

  async acknowledge(id: string, dto?: ActionActorDto): Promise<Incident> {
    const incident = await this.findRequired(id);
    incident.status = IncidentStatus.ACKNOWLEDGED;
    incident.acknowledgedAt = new Date();
    const saved = await this.incidentRepository.save(incident);

    await this.createLog(
      saved.id,
      IncidentActionType.ACKNOWLEDGED,
      'Incident acknowledged',
      dto?.userId ?? null,
    );
    this.realtimeGateway.broadcastIncidentUpdate({
      incidentId: saved.id,
      status: saved.status,
      title: saved.title,
    });

    return saved;
  }

  async resolve(id: string, dto?: ActionActorDto): Promise<Incident> {
    const incident = await this.findRequired(id);
    incident.status = IncidentStatus.RESOLVED;
    incident.resolvedAt = new Date();
    const saved = await this.incidentRepository.save(incident);

    await this.createLog(
      saved.id,
      IncidentActionType.RESOLVED,
      'Incident resolved',
      dto?.userId ?? null,
    );
    this.realtimeGateway.broadcastIncidentUpdate({
      incidentId: saved.id,
      status: saved.status,
      title: saved.title,
    });

    return saved;
  }

  async findLogs(id: string): Promise<IncidentLog[]> {
    await this.findRequired(id);

    return this.incidentLogRepository.find({
      order: { createdAt: 'ASC' },
      relations: { actor: true },
      where: { incidentId: id },
    });
  }

  private async findRequired(id: string): Promise<Incident> {
    const incident = await this.incidentRepository.findOne({ where: { id } });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    return incident;
  }

  private async createLog(
    incidentId: string,
    actionType: IncidentActionType,
    message: string,
    actorId: string | null,
  ): Promise<IncidentLog> {
    return this.incidentLogRepository.save(
      this.incidentLogRepository.create({
        actionType,
        actorId,
        incidentId,
        message,
        metadata: null,
      }),
    );
  }
}
