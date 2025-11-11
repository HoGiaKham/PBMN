// notification.gateway.ts
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { NotificationPayload } from "../../../shared/types/notification.type";

const namespace = process.env.SOCKET_NAMESPACE || "/notification";

@WebSocketGateway({ cors: true, namespace: namespace })
export class NotificationGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId?.toString();
    const groups = (client.handshake.query.groups || "").toString().split(",");
    console.log("userId", userId);
    if (userId) client.join(userId);
    groups.forEach((g) => g && client.join(g));
  }

  @SubscribeMessage("join")
  handleJoinGroup(@ConnectedSocket() client: Socket, @MessageBody() groupId: string) {
    client.join(groupId);
    return { success: true, groupId };
  }

  @SubscribeMessage("leave")
  handleLeaveGroup(@ConnectedSocket() client: Socket, @MessageBody() groupId: string) {
    client.leave(groupId);
    return { success: true, groupId };
  }

  sendToUser<T>(userId: string | number, event: string, data: T) {
    this.server.to(String(userId)).emit(event, data);
  }

  sendToGroup<T>(groupId: string, event: string, data: T) {
    this.server.to(groupId).emit(event, data);
  }

  sendToAll<T>(event: string, data: T) {
    this.server.emit(event, data);
  }

  notifyUser(userId: string | number, data: NotificationPayload) {
    this.sendToUser(userId, "notify", data);
  }
}
