import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { NotificationPayload } from "../../../shared/types/notification.type";
import { Logger } from "@nestjs/common";

const isProd = process.env.NODE_ENV === "production";
@WebSocketGateway({
  cors: true,
  namespace: isProd ? "/api/api/notification" : "/notification",
})
export class NotificationGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(NotificationGateway.name);
  @WebSocketServer() server: Server;

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId;
    this.logger.debug(`[NotificationGateway] Connected userId ${userId}`);

    const groups = (client.handshake.query.groups || "").toString().split(",");
    if (userId) client.join(userId);
    groups.forEach((g) => client.join(g));
  }

  afterInit() {
    this.logger.debug("[NotificationGateway] Initialized");
  }

  sendToUser(
    userId: string | number,
    data: NotificationPayload,
    emitter: string = "notify",
  ) {
    this.server.to(String(userId)).emit(emitter, data);
    this.logger.debug(`[NotificationGateway] sendToUser ${userId}`);
  }

  sendToGroup(groupId: string, data: NotificationPayload) {
    this.server.to(groupId).emit("notify", data);
    this.logger.debug(`[NotificationGateway] sendToGroup`);
  }

  sendToAll(data: NotificationPayload) {
    this.server.emit("notify", data);
    this.logger.debug(`[NotificationGateway] sendToAll`);
  }
}
