# TowerOps Pulse API

TowerOps Pulse is a NestJS modular-monolith backend for telco tower monitoring. It ingests tower heartbeat telemetry, stores historical events, updates the latest tower status, evaluates alert thresholds, and exposes operator actions for alerts and incidents.

## Architecture Overview

- Framework: NestJS with TypeScript.
- Pattern: modular monolith with domain modules under `src/modules`.
- Database: PostgreSQL via TypeORM entities and repositories.
- Latest-state/cache layer: Redis via shared `RedisService`.
- Realtime: Socket.IO WebSocket gateway at namespace `/realtime`.
- Validation: global `ValidationPipe` with whitelist, transform, and forbidden unknown fields.
- Documentation: Swagger UI at `/docs`.
- API prefix: `/api/v1`.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env
```

3. Start local infrastructure:

```bash
docker compose up -d
```

4. Start the API:

```bash
npm run start:dev
```

5. Seed demo data:

```bash
npm run seed
```

Swagger is available at `http://localhost:3000/docs`.

## Environment Variables

- `APP_NAME`: application display name.
- `APP_PORT`: HTTP port, defaults to `3000`.
- `APP_ENV`: runtime environment label.
- `API_PREFIX`: global API prefix, defaults to `api/v1`.
- `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`: PostgreSQL connection.
- `DB_SYNC`: enables TypeORM `synchronize`. Use `true` only for local/demo development, never production.
- `REDIS_HOST`, `REDIS_PORT`: Redis connection.
- `JWT_SECRET`: reserved for future auth implementation.

## API List

- `GET /api/v1/health`
- `GET /api/v1/towers`
- `GET /api/v1/towers/:id`
- `POST /api/v1/telemetry/heartbeat`
- `GET /api/v1/alerts`
- `POST /api/v1/alerts/:id/acknowledge`
- `POST /api/v1/alerts/:id/resolve`
- `GET /api/v1/incidents`
- `POST /api/v1/incidents/:id/acknowledge`
- `POST /api/v1/incidents/:id/resolve`
- `GET /api/v1/incidents/:id/logs`

## Demo Scenario

Send a healthy heartbeat:

```bash
curl -X POST http://localhost:3000/api/v1/telemetry/heartbeat \
  -H "Content-Type: application/json" \
  -d "{\"towerCode\":\"TSEL-JKT-001\",\"eventTime\":\"2026-06-21T10:00:00.000Z\",\"signalStrength\":88,\"latencyMs\":90,\"packetLossPercent\":0.2,\"batteryPercent\":92,\"powerSource\":\"PLN\",\"rawPayload\":{\"demo\":true}}"
```

Send a degraded heartbeat that creates alerts:

```bash
curl -X POST http://localhost:3000/api/v1/telemetry/heartbeat \
  -H "Content-Type: application/json" \
  -d "{\"towerCode\":\"TSEL-JKT-001\",\"eventTime\":\"2026-06-21T10:01:00.000Z\",\"signalStrength\":25,\"latencyMs\":800,\"packetLossPercent\":8,\"batteryPercent\":15,\"powerSource\":\"BATTERY\",\"rawPayload\":{\"demo\":true}}"
```

The API stores a `telemetry_events` row, updates `tower_current_status`, creates breached alerts, writes the latest snapshot to Redis, and broadcasts realtime telemetry/alert events.

## Trade-Offs

- Auth is intentionally not implemented yet; user and role entities are present for future JWT work.
- `DB_SYNC=true` is supported for fast local iteration, but migrations should replace it before production.
- Telemetry alerting creates alert records on threshold breach. Deduplication/suppression windows are a future improvement.
- Incidents are operator-managed in this skeleton; automatic alert-to-incident correlation is intentionally left for the next iteration.

## Future Improvements

- JWT auth, RBAC guards, and operator attribution for acknowledge/resolve actions.
- Scheduler to mark towers `OFFLINE` when heartbeat is stale.
- Alert deduplication, suppression windows, and maintenance-window awareness.
- Automatic incident grouping by tower, cluster, city, and time window.
- Migration files and production-safe database lifecycle.
- External notification integrations for WhatsApp, Telegram, email, and web push.
