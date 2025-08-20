// interfaces/websocket/gateways/chat.gateway.ts
import { Logger } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true, namespace: '/chat' })
export class ChatGateway implements OnGatewayConnection {
  private readonly logger = new Logger(ChatGateway.name);
  @WebSocketServer() server: Server;

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId;
    const groups = (client.handshake.query.groups || '').toString().split(',');
    if (userId) client.join(userId);
    groups.forEach((g) => client.join(g));
  }

  afterInit() {
    this.logger.debug('[ChatGateway] Initialized');
  }

  @SubscribeMessage('chat:send')
  handleMessage(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    const fromUserId = client.handshake.query.userId;
    const payload = { fromUserId, content: data.content };

    if (data.toUserId)
      this.server.to(data.toUserId).emit('chat:message', payload);
    else if (data.toGroupId)
      this.server.to(data.toGroupId).emit('chat:message', payload);
    else this.server.emit('chat:message', payload);
  }

  sendToUser(userId: string, payload: any) {
    this.server.to(userId).emit('chat:message', payload);
  }

  sendToGroup(groupId: string, payload: any) {
    this.server.to(groupId).emit('chat:message', payload);
  }

  sendToAll(payload: any) {
    this.server.emit('chat:message', payload);
  }
}
