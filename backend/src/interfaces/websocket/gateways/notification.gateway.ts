// Backend: notification.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  SubscribeMessage, // ← Thêm import này
  MessageBody,
  ConnectedSocket,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { NotificationPayload } from "../../../shared/types/notification.type";
import { Logger } from "@nestjs/common";

const isProd = process.env.NODE_ENV === "production";

@WebSocketGateway({
  cors: true,
  namespace: isProd ? "/backend/notification" : "/notification",
})
export class NotificationGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(NotificationGateway.name);
  @WebSocketServer() server: Server;

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId;
    this.logger.debug(`[NotificationGateway] Connected userId ${userId}`);

    const groups = (client.handshake.query.groups || "").toString().split(",");
    if (userId) client.join(String(userId));
    groups.forEach((g) => {
      if (g) client.join(g);
    });
  }

  afterInit() {
    this.logger.debug("[NotificationGateway] Initialized");
  }

  @SubscribeMessage("join")
  handleJoinGroup(
    @ConnectedSocket() client: Socket,
    @MessageBody() groupId: string,
  ) {
    client.join(groupId);
    this.logger.debug(
      `[NotificationGateway] Client ${client.id} joined group: ${groupId}`,
    );
    return { success: true, groupId };
  }

  @SubscribeMessage("leave")
  handleLeaveGroup(
    @ConnectedSocket() client: Socket,
    @MessageBody() groupId: string,
  ) {
    client.leave(groupId);
    this.logger.debug(
      `[NotificationGateway] Client ${client.id} left group: ${groupId}`,
    );
    return { success: true, groupId };
  }

  sendToUser(
    userId: string | number,
    data: NotificationPayload,
    emitter: string = "notify",
  ) {
    this.server.to(String(userId)).emit(emitter, data);
    this.logger.debug(`[NotificationGateway] sendToUser ${userId}`);
  }

  sendToGroup(
    groupId: string,
    data: NotificationPayload,
    emitter: string = "notify",
  ) {
    this.server.to(groupId).emit(emitter, data);
    this.logger.debug(`[NotificationGateway] sendToGroup ${groupId}`);
  }

  sendToAll(data: NotificationPayload) {
    this.server.emit("notify", data);
    this.logger.debug(`[NotificationGateway] sendToAll`);
  }
}
