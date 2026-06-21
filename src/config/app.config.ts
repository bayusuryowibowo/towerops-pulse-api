import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  apiPrefix: process.env.API_PREFIX ?? 'api/v1',
  env: process.env.APP_ENV ?? 'development',
  name: process.env.APP_NAME ?? 'TowerOps Pulse API',
  port: Number(process.env.APP_PORT ?? 3000),
}));
