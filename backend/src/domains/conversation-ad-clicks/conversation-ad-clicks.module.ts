import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConversationAdClickEntity } from "./entities/conversation-ad-click.entity";
import { ConversationAdClicksService } from "./conversation-ad-clicks.service";

@Module({
  imports: [TypeOrmModule.forFeature([ConversationAdClickEntity])],
  providers: [ConversationAdClicksService],
  exports: [ConversationAdClicksService],
})
export class ConversationAdClicksModule {}
