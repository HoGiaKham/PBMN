import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { BaseRepository } from "src/common/base/base.repository";
import { Repository } from "typeorm";
import { ConversationOrderEntity } from "../entities/conversation-order.entity";
import { IConversationOrderRepository } from "./conversation-order.repository.interface";

/**
 * TypeORM implementation của IConversationOrderRepository
 */
@Injectable()
export class ConversationOrderRepository
  extends BaseRepository<ConversationOrderEntity>
  implements IConversationOrderRepository
{
  constructor(
    @InjectRepository(ConversationOrderEntity)
    protected readonly repository: Repository<ConversationOrderEntity>,
  ) {
    super(repository);
  }

  async findAllByConversationId(conversationId: string): Promise<ConversationOrderEntity[]> {
    return this.repository.find({
      where: { conversationId },
      relations: ["creator", "updater"],
      select: {
        creator: {
          id: true,
          username: true,
          fullName: true,
        },
        updater: {
          id: true,
          username: true,
          fullName: true,
        },
      },
      order: { createdAt: "DESC" },
    });
  }

  async findAllOrders(): Promise<ConversationOrderEntity[]> {
    return this.repository.find({
      relations: ["creator", "updater"],
      select: {
        creator: {
          id: true,
          username: true,
          fullName: true,
        },
        updater: {
          id: true,
          username: true,
          fullName: true,
        },
      },
      order: { createdAt: "DESC" },
    });
  }
}

