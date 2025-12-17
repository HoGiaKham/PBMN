import { Injectable } from "@nestjs/common";
import { Inject } from "@nestjs/common";
import { MessageRepositoryToken } from "src/shared/tokens/di.tokens";
import { IMessageRepository } from "../../domain/repositories/message.repository.interface";
import { MessageEntity } from "../../domain/entities/message.entity";

/**
 * Use case: Lấy message theo ID
 */
@Injectable()
export class GetMessageByIdUseCase {
  constructor(
    @Inject(MessageRepositoryToken)
    private readonly messageRepository: IMessageRepository,
  ) {}

  async execute(id: string): Promise<MessageEntity | null> {
    return this.messageRepository.findById(id);
  }
}

