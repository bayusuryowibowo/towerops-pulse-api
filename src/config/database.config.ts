import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  database: process.env.DB_NAME ?? 'towerops_pulse',
  host: process.env.DB_HOST ?? 'localhost',
  logging: process.env.DB_LOGGING === 'true',
  password: process.env.DB_PASSWORD ?? 'towerops',
  port: Number(process.env.DB_PORT ?? 5432),
  synchronize: process.env.DB_SYNC === 'true',
  username: process.env.DB_USERNAME ?? 'towerops',
}));
