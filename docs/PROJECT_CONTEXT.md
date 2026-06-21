Project Context: TowerOps Pulse

TowerOps Pulse is a portfolio-grade backend project designed for a Fullstack Developer in a telco environment. The target domain is national-scale tower/infrastructure monitoring, similar to NOC-style operational systems that track tower health, heartbeat status, signal quality, network latency, packet loss, power/battery state, alerts, and incidents across regions in Indonesia.

The project should not be a generic CRUD app. It should feel like a mini command center backend for telco infrastructure monitoring.

Core product idea:

* A tower/site periodically sends telemetry or heartbeat events.
* The backend receives telemetry events.
* The backend stores raw telemetry history.
* The backend updates the latest tower status snapshot.
* The backend evaluates alert rules.
* If a metric breaches a threshold, the backend creates alerts.
* Alerts can be acknowledged or resolved by an operator.
* Related alerts can be grouped into incidents.
* Incidents have status lifecycle, severity, impact level, assignment, and timeline logs.
* The frontend will later show a real-time dashboard, national/regional filters, tower status cards, alert center, incident list, and operator actions.

Main business entities:

1. Region hierarchy:

    * regions
    * provinces
    * cities
    * clusters

2. Tower master data:

    * tower_sites
    * tower_devices

3. Monitoring data:

    * telemetry_events as historical raw telemetry
    * tower_current_status as latest snapshot for fast dashboard read

4. Alerting:

    * alert_rules as threshold definitions
    * alerts as triggered alert records

5. Incident management:

    * incidents as grouped operational events
    * incident_alerts as many-to-many mapping between incidents and alerts
    * incident_logs as timeline/audit trail

6. Field operation:

    * maintenance_tasks for dispatching field engineers

7. Notification:

    * notification_logs for future email/WhatsApp/Telegram/web-push integration

Expected monitoring metrics:

* signalStrength: 0 to 100
* latencyMs
* packetLossPercent
* batteryPercent
* powerSource: PLN, BATTERY, GENSET, UNKNOWN
* temperatureCelsius
* lastHeartbeatAt
* tower status: ONLINE, DEGRADED, OFFLINE, MAINTENANCE, UNKNOWN

MVP status calculation:

* If signalStrength < 40, status should become DEGRADED.
* If latencyMs > 500, status should become DEGRADED.
* If packetLossPercent > 5, status should become DEGRADED.
* If batteryPercent < 20, status should become DEGRADED.
* If all key metrics are healthy, status should become ONLINE.
* OFFLINE detection can be implemented later using a scheduler that checks towers with lastHeartbeatAt older than a threshold, for example 60 seconds or 5 minutes.

MVP alert rules:

* HIGH_LATENCY: latency_ms > 500, severity MEDIUM
* LOW_SIGNAL: signal_strength < 40, severity HIGH
* BATTERY_LOW: battery_percent < 20, severity HIGH
* PACKET_LOSS_HIGH: packet_loss_percent > 5, severity HIGH

Alert lifecycle:

* OPEN: alert has just been created.
* ACKNOWLEDGED: operator has seen and accepted responsibility.
* RESOLVED: issue has been fixed or metric recovered.
* SUPPRESSED: alert is ignored or hidden by rule/maintenance window.

Incident lifecycle:

* OPEN: incident created.
* ACKNOWLEDGED: NOC operator has acknowledged.
* ASSIGNED: assigned to a user or field engineer.
* IN_PROGRESS: investigation or field handling is ongoing.
* RESOLVED: technical problem is resolved.
* CLOSED: final administrative closure.

Incident grouping idea:

* For MVP, create one incident per critical/high alert if no active incident exists for the same tower or cluster.
* Later improvement: correlate multiple alerts from the same city/cluster within a time window, e.g. 5 minutes, into one regional incident.
* Example: if 10 towers in Jakarta Selatan drop within 3 minutes, the system should create one incident titled "Regional outage suspected - Jakarta Selatan" instead of 10 separate incidents.

Realtime expectation:

* The backend should expose a WebSocket gateway.
* When telemetry is received, broadcast latest tower status.
* When an alert is created, broadcast alert event.
* When an incident is created or updated, broadcast incident event.
* This allows the Next.js frontend to update the dashboard without refresh.

Demo scenario:

1. Seed several towers in Jakarta Selatan / Gatot Subroto area.
2. Send a healthy heartbeat for TSEL-JKT-001.
3. Dashboard would show ONLINE.
4. Send telemetry with latencyMs=800 or signalStrength=25.
5. Backend updates current status to DEGRADED.
6. Backend creates alert.
7. Backend optionally creates incident.
8. Operator acknowledges alert or incident.
9. Operator resolves alert or incident.
10. Incident logs show the full timeline.

Design principle:

* This is a modular monolith. Keep the codebase in one deployable app, but separate domain modules clearly.
* The system should be easy to explain in interviews:
  "Telemetry comes in, status is updated, alert rules are evaluated, incidents are created, and operators can act on them in real time."
* Make the code clean, practical, and demonstrable rather than over-complicated.
