import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FacebookCommentEntity } from "./domain/entities/facebook-comment.entity";
// import { FacebookCommentsController } from "./facebook-comments.controller";
import { FacebookCommentRepository } from "./domain/repositories/facebook-comment.repository";
// import { IFacebookCommentRepository } from "./domain/repositories/facebook-comment.repository.interface";
import { CreateOrUpdateCommentFromWebhookUseCase } from "./application/use-cases/create-or-update-comment-from-webhook.usecase";
// import { GetCommentByIdUseCase } from "./application/use-cases/get-comment-by-id.usecase";
// import { GetCommentByCommentIdUseCase } from "./application/use-cases/get-comment-by-comment-id.usecase";
// import { GetCommentsByPostIdUseCase } from "./application/use-cases/get-comments-by-post-id.usecase";
// import { GetCommentsByChannelIdUseCase } from "./application/use-cases/get-comments-by-channel-id.usecase";
import { CreateCommentToFacebookUseCase } from "./application/use-cases/create-comment-to-facebook.usecase";
import { DeleteCommentFromFacebookUseCase } from "./application/use-cases/delete-comment-from-facebook.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([FacebookCommentEntity]),
    HttpModule,
  ],
  // controllers: [FacebookCommentsController],
  providers: [
    {
      provide: "IFacebookCommentRepository",
      useClass: FacebookCommentRepository,
    },
    CreateOrUpdateCommentFromWebhookUseCase,
    // GetCommentByIdUseCase,
    // GetCommentByCommentIdUseCase,
    // GetCommentsByPostIdUseCase,
    // GetCommentsByChannelIdUseCase,
    CreateCommentToFacebookUseCase,
    DeleteCommentFromFacebookUseCase,
  ],
  exports: [
    CreateOrUpdateCommentFromWebhookUseCase,
    // GetCommentByIdUseCase,
    // GetCommentByCommentIdUseCase,
    // GetCommentsByPostIdUseCase,
    // GetCommentsByChannelIdUseCase,
    CreateCommentToFacebookUseCase,
    DeleteCommentFromFacebookUseCase,
    "IFacebookCommentRepository",
  ],
})
export class FacebookCommentsModule {}
