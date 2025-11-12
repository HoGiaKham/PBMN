import { Injectable } from "@nestjs/common";
import { DataSource, Repository } from "typeorm";
import { ChatMessage } from "../entities/chat-message.entity";

@Injectable()
export class ChatMessageRepository extends Repository<ChatMessage> {
  constructor(private readonly dataSource: DataSource) {
    super(ChatMessage, dataSource.manager);
  }

  async findLatestMessagesByRoomIds(roomIds: string[]) {
    if (!roomIds.length) return [];

    const subQuery = this.createQueryBuilder("m")
      .select("m.roomId", "roomId")
      .addSelect("MAX(m.createdAt)", "createdAt")
      .where("m.roomId IN (:...roomIds)", { roomIds })
      .groupBy("m.roomId");

    return this.createQueryBuilder("message")
      .innerJoin(
        "(" + subQuery.getQuery() + ")",
        "latest",
        "latest.roomId = message.roomId AND latest.createdAt = message.createdAt",
      )
      .leftJoinAndSelect("message.sender", "sender")
      .setParameters(subQuery.getParameters())
      .getMany();
  }
}

