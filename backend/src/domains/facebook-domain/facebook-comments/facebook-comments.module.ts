import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FacebookCommentEntity } from "./entities/facebook-comment.entity";
import { FacebookCommentsController } from "./facebook-comments.controller";
import { FacebookCommentsService } from "./facebook-comments.service";

@Module({
  imports: [TypeOrmModule.forFeature([FacebookCommentEntity])],
  controllers: [FacebookCommentsController],
  providers: [FacebookCommentsService],
  exports: [FacebookCommentsService],
})
export class FacebookCommentsModule {}

