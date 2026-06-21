import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnApplicationShutdown {
  private readonly client: Redis;

  constructor(configService: ConfigService) {
    this.client = new Redis({
      enableOfflineQueue: false,
      host: configService.get<string>('redis.host', 'localhost'),
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      port: configService.get<number>('redis.port', 6379),
    });

    this.client.on('error', () => undefined);
  }

  getClient(): Redis {
    return this.client;
  }

  async setJson(
    key: string,
    value: Record<string, unknown>,
    ttlSeconds?: number,
  ): Promise<void> {
    if (this.client.status === 'wait') {
      await this.client.connect();
    }

    const payload = JSON.stringify(value);
    if (ttlSeconds) {
      await this.client.set(key, payload, 'EX', ttlSeconds);
      return;
    }

    await this.client.set(key, payload);
  }

  onApplicationShutdown(): void {
    this.client.disconnect();
  }
}
