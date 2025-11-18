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
      .select("m.room_id", "room_id")
      .addSelect("MAX(m.created_at)", "created_at")
      .where("m.room_id IN (:...roomIds)", { roomIds })
      .groupBy("m.room_id");

    return this.createQueryBuilder("message")
      .innerJoin(
        "(" + subQuery.getQuery() + ")",
        "latest",
        "latest.room_id = message.room_id AND latest.created_at = message.created_at",
      )
      .leftJoinAndSelect("message.sender", "sender")
      .setParameters(subQuery.getParameters())
      .getMany();
  }
}
