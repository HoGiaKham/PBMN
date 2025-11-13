import { Injectable, Logger } from "@nestjs/common";
import { DataSource, In, Repository } from "typeorm";
import { ChatRoom } from "../entities/chat-room.entity";
import { ChatRoomType } from "../entities/chat-room-type.enum";
import { DB_DEFAULT_NOW } from "src/infrastructure/database/database.constants";

@Injectable()
export class ChatRoomRepository extends Repository<ChatRoom> {
  private readonly logger = new Logger(ChatRoomRepository.name);

  constructor(private readonly dataSource: DataSource) {
    super(ChatRoom, dataSource.manager);
  }

  async findDirectRoomBetweenUsers(userAId: string, userBId: string) {
    return this.createQueryBuilder("room")
      .innerJoin(
        "room.participants",
        "participantA",
        "participantA.userId = :userAId",
        {
          userAId,
        },
      )
      .innerJoin(
        "room.participants",
        "participantB",
        "participantB.userId = :userBId",
        {
          userBId,
        },
      )
      .where("room.type = :type", { type: ChatRoomType.DIRECT })
      .andWhere("room.deletedAt IS NULL")
      .getOne();
  }

  async findRoomsForUser(
    userId: string,
    options: { keyword?: string; skip?: number; take?: number } = {},
  ) {
    const { keyword, skip, take } = options;

    const qb = this.createQueryBuilder("room")
      .innerJoin(
        "room.participants",
        "participant",
        "participant.userId = :userId",
        {
          userId,
        },
      )
      .leftJoinAndSelect("room.participants", "participants")
      .leftJoinAndSelect("participants.user", "participantUser")
      .andWhere("room.deletedAt IS NULL")
      .addOrderBy("room.lastMessageAt", "DESC")
      .addOrderBy("room.updatedAt", "DESC");

    if (keyword) {
      qb.andWhere(
        "(room.name LIKE :like OR participantUser.fullName LIKE :like OR participantUser.username LIKE :like)",
        { like: `%${keyword}%` },
      );
    }

    if (skip !== undefined) {
      qb.skip(skip);
    }

    if (take !== undefined) {
      qb.take(take);
    }

    return qb.getMany();
  }

  async updateLastMessageAt(roomId: string, date: Date) {
    await this.update({ id: roomId }, { lastMessageAt: date });
  }

  async softRemoveRoom(roomId: string) {
    this.logger.debug(`Soft removing chat room ${roomId}`);
    await this.createQueryBuilder()
      .update(ChatRoom)
      .set({ deletedAt: DB_DEFAULT_NOW })
      .where("id = :roomId", { roomId })
      .execute();
  }

  async findManyByIds(roomIds: string[]) {
    if (!roomIds.length) return [];
    return this.find({
      where: {
        id: In(roomIds),
      },
      relations: {
        participants: {
          user: true,
        },
      },
    });
  }
}
