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

3. Start local infrastructure, or use your own local PostgreSQL and Redis:

```bash
docker compose up -d
```

4. Seed demo data:

```bash
npm run seed
```

5. Start the API:

```bash
npm run start:dev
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
- `GET /api/v1/dashboard/summary`
- `GET /api/v1/dashboard/region-health`
- `GET /api/v1/towers`
- `GET /api/v1/towers/:id`
- `GET /api/v1/towers/:id/alerts`
- `GET /api/v1/towers/:id/timeline`
- `GET /api/v1/telemetry`
- `POST /api/v1/telemetry/heartbeat`
- `GET /api/v1/alerts`
- `GET /api/v1/alerts/:id`
- `POST /api/v1/alerts/:id/acknowledge`
- `POST /api/v1/alerts/:id/resolve`
- `GET /api/v1/incidents`
- `GET /api/v1/incidents/:id`
- `POST /api/v1/incidents/:id/acknowledge`
- `POST /api/v1/incidents/:id/resolve`
- `GET /api/v1/incidents/:id/logs`
- `GET /api/v1/simulator/options`

## Frontend Page Wiring

Dashboard:

- KPI Cards: `GET /api/v1/dashboard/summary`.
- Map/Region Health: `GET /api/v1/dashboard/region-health`.
- Live Alert Feed: `GET /api/v1/dashboard/summary` plus realtime `alert.created`.
- Active Incidents: `GET /api/v1/dashboard/summary` plus realtime `incident.created` and `incident.updated`.
- Severity Chart: `GET /api/v1/dashboard/summary`.

Towers:

- Filter + Search: `GET /api/v1/towers?search=TSEL&status=ONLINE`.
- Tower Table: `GET /api/v1/towers`.
- Status Badge and Last Heartbeat: returned in tower list as `status`, `currentStatus`, and `lastHeartbeatAt`.
- View Detail: `GET /api/v1/towers/:id`.

Tower Detail:

- Tower Profile and Current Metrics: `GET /api/v1/towers/:id`.
- Telemetry Chart: `GET /api/v1/telemetry?towerId={towerId}&limit=100`.
- Active Alerts: `GET /api/v1/towers/:id/alerts`.
- Event Timeline: `GET /api/v1/towers/:id/timeline`.

Incidents:

- Board/Table: `GET /api/v1/incidents?active=true`.
- Severity and SLA Timer: returned by `GET /api/v1/incidents` as `severity` and `sla`.
- Acknowledge/Resolve: `POST /api/v1/incidents/:id/acknowledge` and `POST /api/v1/incidents/:id/resolve`.
- Timeline Log: `GET /api/v1/incidents/:id/logs`.

Simulator:

- Dropdowns and presets: `GET /api/v1/simulator/options`.
- Submit heartbeat: `POST /api/v1/telemetry/heartbeat`.

## Demo Scenario

Send a healthy heartbeat:

```bash
curl -X POST http://localhost:3000/api/v1/telemetry/heartbeat \
  -H "Content-Type: application/json" \
  -d "{\"towerCode\":\"TSEL-JKT-001\",\"deviceCode\":\"DEVICE-RADIO-001\",\"eventTime\":\"2026-06-21T10:00:00.000Z\",\"signalStrength\":88,\"latencyMs\":90,\"packetLossPercent\":0.2,\"batteryPercent\":92,\"powerSource\":\"PLN\",\"temperatureCelsius\":31.5,\"rawPayload\":{\"demo\":true}}"
```

Send a degraded heartbeat that creates alerts and an incident:

```bash
curl -X POST http://localhost:3000/api/v1/telemetry/heartbeat \
  -H "Content-Type: application/json" \
  -d "{\"towerCode\":\"TSEL-JKT-001\",\"deviceCode\":\"DEVICE-RADIO-001\",\"eventTime\":\"2026-06-21T10:01:00.000Z\",\"signalStrength\":25,\"latencyMs\":800,\"packetLossPercent\":8.5,\"batteryPercent\":15,\"powerSource\":\"BATTERY\",\"temperatureCelsius\":38.5,\"rawPayload\":{\"demo\":true}}"
```

Check alerts and incidents:

```bash
curl "http://localhost:3000/api/v1/dashboard/summary"
curl "http://localhost:3000/api/v1/dashboard/region-health"
curl "http://localhost:3000/api/v1/towers?search=TSEL"
curl "http://localhost:3000/api/v1/telemetry?towerCode=TSEL-JKT-001&limit=20"
curl "http://localhost:3000/api/v1/alerts?active=true"
curl "http://localhost:3000/api/v1/incidents?active=true"
curl "http://localhost:3000/api/v1/simulator/options"
```

Acknowledge or resolve with an optional actor:

```bash
curl -X POST http://localhost:3000/api/v1/alerts/{alertId}/acknowledge \
  -H "Content-Type: application/json" \
  -d "{}"

curl -X POST http://localhost:3000/api/v1/incidents/{incidentId}/resolve \
  -H "Content-Type: application/json" \
  -d "{}"
```

The API stores a `telemetry_events` row, updates `tower_current_status`, creates non-duplicate OPEN alerts for breached rules, creates or updates an active incident for HIGH/CRITICAL alerts, writes incident logs, caches latest status in Redis, and broadcasts `tower.status.updated`, `alert.created`, `incident.created`, and `incident.updated`.

## Trade-Offs

- Auth is intentionally not implemented yet; user and role entities are present for future JWT work.
- `DB_SYNC=true` is supported for fast local iteration, but migrations should replace it before production.
- Telemetry alerting suppresses duplicate OPEN alerts for the same tower and rule.
- Incident correlation is intentionally simple: HIGH/CRITICAL alerts attach to an active incident on the same tower or cluster, otherwise a new SITE incident is created.

## Future Improvements

- JWT auth, RBAC guards, and operator attribution for acknowledge/resolve actions.
- Scheduler to mark towers `OFFLINE` when heartbeat is stale.
- Alert deduplication, suppression windows, and maintenance-window awareness.
- Automatic incident grouping by tower, cluster, city, and time window.
- Migration files and production-safe database lifecycle.
- External notification integrations for WhatsApp, Telegram, email, and web push.
