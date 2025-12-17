import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FacebookCommentEntity } from "src/domains/facebook-domain/facebook-comments/domain/entities/facebook-comment.entity";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { CommentController } from "./interface/controllers/comment.controller";
import { FacebookCommentsModule } from "src/domains/facebook-domain/facebook-comments/facebook-comments.module";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { MessageModule } from "src/domains/message/message.module";
import { SendCommentUseCase } from "./application/use-cases/send-comment.usecase";
import { LikeCommentUseCase } from "./application/use-cases/like-comment.usecase";
import { ReplyCommentUseCase } from "./application/use-cases/reply-comment.usecase";
import { HideCommentUseCase } from "./application/use-cases/hide-comment.usecase";
import { DeleteCommentUseCase } from "./application/use-cases/delete-comment.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([FacebookCommentEntity, ConversationEntity]),
    HttpModule,
    FacebookCommentsModule,
    ChannelsModule,
    WebsocketModule,
    MessageModule,
  ],
  controllers: [CommentController],
  providers: [
    SendCommentUseCase,
    LikeCommentUseCase,
    ReplyCommentUseCase,
    HideCommentUseCase,
    DeleteCommentUseCase,
  ],
  exports: [],
})
export class CommentModule { }

