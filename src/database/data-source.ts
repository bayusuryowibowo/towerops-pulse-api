import 'dotenv/config';
import { DataSource } from 'typeorm';

const parseBoolean = (value: string | undefined): boolean => value === 'true';

export default new DataSource({
  database: process.env.DB_NAME ?? 'towerops_pulse',
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  host: process.env.DB_HOST ?? 'localhost',
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  password: process.env.DB_PASSWORD ?? 'towerops',
  port: Number(process.env.DB_PORT ?? 5432),
  synchronize: parseBoolean(process.env.DB_SYNC),
  type: 'postgres',
  username: process.env.DB_USERNAME ?? 'towerops',
});
