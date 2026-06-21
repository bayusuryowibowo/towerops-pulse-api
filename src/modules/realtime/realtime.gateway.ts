import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    credentials: true,
    origin: [
      'http://localhost:3000',
      'http://localhost:5173',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:5173',
    ],
  },
  namespace: 'realtime',
})
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer()
  server?: Server;

  handleConnection(client: Socket): void {
    client.emit('connected', {
      namespace: 'realtime',
      timestamp: new Date().toISOString(),
    });
  }

  broadcastTelemetryUpdate(payload: Record<string, unknown>): void {
    this.server?.emit('telemetry.updated', payload);
  }

  broadcastTowerStatusUpdated(payload: Record<string, unknown>): void {
    this.server?.emit('tower.status.updated', payload);
  }

  broadcastAlertCreated(payload: Record<string, unknown>): void {
    this.server?.emit('alert.created', payload);
  }

  broadcastAlertUpdate(payload: Record<string, unknown>): void {
    this.server?.emit('alert.updated', payload);
  }

  broadcastIncidentCreated(payload: Record<string, unknown>): void {
    this.server?.emit('incident.created', payload);
  }

  broadcastIncidentUpdate(payload: Record<string, unknown>): void {
    this.server?.emit('incident.updated', payload);
  }
}
