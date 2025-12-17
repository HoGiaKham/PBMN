import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { MessageEntity } from "../../domain/entities/message.entity";

/**
 * Use case: Cập nhật message theo messageId
 */
@Injectable()
export class UpdateMessageByMessageIdUseCase {
  constructor(
    @InjectRepository(MessageEntity)
    private readonly messageRepository: Repository<MessageEntity>,
  ) {}

  async execute(
    messageId: string,
    data: Partial<MessageEntity>,
  ): Promise<number> {
    const result = await this.messageRepository
      .createQueryBuilder()
      .update(MessageEntity)
      .set(data)
      .where("messageId = :messageId", { messageId })
      .execute();

    return result.affected || 0;
  }
}

