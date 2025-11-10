import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { MessageEntity } from "src/domains/facebook-domain/facebook-messages/entities/message.entity";
import { MessageController } from "./message.controller";
import { MessageService } from "./message.service";
import { MessageRepository } from "./repositories/message.repository";
import { MessageRepositoryToken } from "./repositories/message.repository.interface";

@Module({
  imports: [TypeOrmModule.forFeature([MessageEntity])],
  controllers: [MessageController],
  providers: [
    MessageService,
    {
      provide: MessageRepositoryToken,
      useClass: MessageRepository,
    },
  ],
  exports: [MessageService, MessageRepositoryToken],
})
export class MessageModule {}

