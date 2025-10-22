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
    // this.logger.debug(
    //   `[NotificationGateway] Client ${client.id} joined group: ${groupId}`,
    // );
    return { success: true, groupId };
  }

  @SubscribeMessage("leave")
  handleLeaveGroup(
    @ConnectedSocket() client: Socket,
    @MessageBody() groupId: string,
  ) {
    client.leave(groupId);
    // this.logger.debug(
    //   `[NotificationGateway] Client ${client.id} left group: ${groupId}`,
    // );
    return { success: true, groupId };
  }

  /**
   * Send data to specific user
   * @param userId - User ID
   * @param emitter - Event name
   * @param data - Payload to send
   */
  sendToUser<T = any>(userId: string | number, emitter: string, data: T) {
    this.server.to(String(userId)).emit(emitter, data);
    // this.logger.debug(
    //   `[NotificationGateway] sendToUser userId=${userId}, event=${emitter}`,
    // );
  }

  /**
   * Send data to specific group
   * @param groupId - Group ID
   * @param emitter - Event name
   * @param data - Payload to send
   */
  sendToGroup<T = any>(groupId: string, emitter: string, data: T) {
    this.server.to(groupId).emit(emitter, data);
    // this.logger.debug(
    //   `[NotificationGateway] sendToGroup groupId=${groupId}, event=${emitter}`,
    // );
  }

  /**
   * Send data to all connected clients
   * @param emitter - Event name
   * @param data - Payload to send
   */
  sendToAll<T = any>(emitter: string, data: T) {
    this.server.emit(emitter, data);
    // this.logger.debug(`[NotificationGateway] sendToAll event=${emitter}`);
  }

  /**
   * Legacy method for backward compatibility
   * Send notification to specific user
   */
  notifyUser(userId: string | number, data: NotificationPayload) {
    this.sendToUser(userId, "notify", data);
  }
}
