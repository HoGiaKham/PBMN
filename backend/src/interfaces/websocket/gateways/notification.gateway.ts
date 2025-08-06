import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { NotificationPayload } from '../types/notification.types';

@WebSocketGateway({ cors: true, namespace: '/notification' })
export class NotificationGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer() server: Server;

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId;
    console.log(`NotificationGateway: Connected User ID ${userId}`);

    const groups = (client.handshake.query.groups || '').toString().split(',');
    if (userId) client.join(userId);
    groups.forEach((g) => client.join(g));
  }

  afterInit() {
    console.log('[NotificationGateway] Initialized');
  }

  sendToUser(userId: string | number, data: NotificationPayload) {
    this.server.to(String(userId)).emit('notify', data);
  }

  sendToGroup(groupId: string, data: NotificationPayload) {
    this.server.to(groupId).emit('notify', data);
  }

  sendToAll(data: NotificationPayload) {
    this.server.emit('notify', data);
  }
}
