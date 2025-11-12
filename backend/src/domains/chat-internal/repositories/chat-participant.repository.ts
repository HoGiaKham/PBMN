import { Injectable } from "@nestjs/common";
import { DataSource, Repository } from "typeorm";
import { ChatParticipant } from "../entities/chat-participant.entity";

@Injectable()
export class ChatParticipantRepository extends Repository<ChatParticipant> {
  constructor(private readonly dataSource: DataSource) {
    super(ChatParticipant, dataSource.manager);
  }

  async isUserInRoom(roomId: string, userId: number) {
    const count = await this.count({
      where: { roomId, userId },
    });
    return count > 0;
  }

  async findAdminIds(roomId: string) {
    const participants = await this.find({
      select: ["userId"],
      where: { roomId, isAdmin: true },
    });
    return participants.map((p) => p.userId);
  }
}

