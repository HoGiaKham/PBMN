import { Injectable } from "@nestjs/common";
import { Inject } from "@nestjs/common";
import { MessageRepositoryToken } from "src/shared/tokens/di.tokens";
import { IMessageRepository } from "../../domain/repositories/message.repository.interface";
import { MessageEntity } from "../../domain/entities/message.entity";

/**
 * Use case: Tạo message mới
 */
@Injectable()
export class CreateMessageUseCase {
  constructor(
    @Inject(MessageRepositoryToken)
    private readonly messageRepository: IMessageRepository,
  ) {}

  async execute(data: Partial<MessageEntity>): Promise<MessageEntity | null> {
    return this.messageRepository.upsertMessage(data);
  }
}

