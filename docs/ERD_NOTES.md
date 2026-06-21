# ERD Notes

TowerOps Pulse uses a domain-first schema for tower monitoring, alerting, and incident operations.

## Core Relationships

- `roles` has many `users`.
- `regions` has many `provinces`; `provinces` has many `cities`; `cities` has many `clusters`.
- `tower_sites` belongs to one `cluster` and one `city`.
- `tower_devices` belongs to one `tower_site`.
- `telemetry_events` belongs to one `tower_site` and optionally one `tower_device`.
- `tower_current_status` has one row per `tower_site` through a unique `tower_id`.
- `alert_rules` can be referenced by many `alerts`.
- `alerts` belongs to a tower, optionally a device, optionally a rule, and optionally a telemetry event.
- `incidents` can be scoped to a region, province, city, cluster, and primary tower.
- `incident_alerts` maps many alerts to many incidents and is unique by `incident_id` plus `alert_id`.
- `incident_logs` stores timeline actions for one incident.
- `maintenance_tasks` dispatch field work for one incident and tower.
- `notification_logs` records notification attempts for alerts or incidents.

## Operational Flow

1. A tower sends `POST /telemetry/heartbeat`.
2. The API creates a `telemetry_events` record.
3. The API upserts `tower_current_status` for dashboard reads.
4. Active `alert_rules` are evaluated against the heartbeat metrics.
5. Breached rules create `alerts` with `OPEN` status.
6. Operators acknowledge or resolve alerts and incidents.
7. Realtime events are broadcast to connected dashboard clients.

## Local Development Note

The `.env.example` sets `DB_SYNC=true` so TypeORM creates the schema quickly for demos. Replace this with migrations before production use.
