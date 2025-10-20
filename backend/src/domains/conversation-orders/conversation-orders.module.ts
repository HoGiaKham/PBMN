import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

// Entities
import { ConversationOrderEntity } from "./entities/conversation-order.entity";

// Service
import { ConversationOrdersService } from "./conversation-orders.service";

// Controller
import { ConversationOrdersController } from "./conversation-orders.controller";

// Repositories
import { ConversationOrderRepository } from "./repositories/conversation-order.repository";
import { ConversationOrderRepositoryToken } from "./repositories/conversation-order.repository.interface";

@Module({
  imports: [TypeOrmModule.forFeature([ConversationOrderEntity])],
  controllers: [ConversationOrdersController],
  providers: [
    ConversationOrdersService,
    {
      provide: ConversationOrderRepositoryToken,
      useClass: ConversationOrderRepository,
    },
  ],
  exports: [ConversationOrdersService, ConversationOrderRepositoryToken],
})
export class ConversationOrdersModule {}

