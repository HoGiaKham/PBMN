import {
  Body,
  Controller,
  Delete,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserInfo } from "src/common/decorators/current-user-info.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { User } from "src/domains/users/domain/entities/user.entity";
import { HideCommentDto } from "../../application/dto/hide-comment.dto";
import { LikeCommentDto } from "../../application/dto/like-comment.dto";
import { ReplyCommentDto } from "../../application/dto/reply-comment.dto";
import { SendCommentDto } from "../../application/dto/send-comment.dto";
import { DeleteCommentUseCase } from "../../application/use-cases/delete-comment.usecase";
import { HideCommentUseCase } from "../../application/use-cases/hide-comment.usecase";
import { LikeCommentUseCase } from "../../application/use-cases/like-comment.usecase";
import { ReplyCommentUseCase } from "../../application/use-cases/reply-comment.usecase";
import { SendCommentUseCase } from "../../application/use-cases/send-comment.usecase";

@UseGuards(JwtAuthGuard)
@Controller("comments")
export class CommentController {
  constructor(
    private readonly sendCommentUseCase: SendCommentUseCase,
    private readonly likeCommentUseCase: LikeCommentUseCase,
    private readonly replyCommentUseCase: ReplyCommentUseCase,
    private readonly hideCommentUseCase: HideCommentUseCase,
    private readonly deleteCommentUseCase: DeleteCommentUseCase,
  ) {}

  // POST /comments/send
  @Post("send")
  async sendComment(
    @CurrentUserInfo() user: User,
    @Body() dto: SendCommentDto,
  ) {
    return this.sendCommentUseCase.execute(user, dto);
  }

  // POST /comments/like
  @Post("like")
  async likeComment(
    @CurrentUserInfo() user: User,
    @Body() dto: LikeCommentDto,
  ) {
    return this.likeCommentUseCase.execute(user, dto);
  }

  // POST /comments/reply
  @Post("reply")
  async replyComment(
    @CurrentUserInfo() user: User,
    @Body() dto: ReplyCommentDto,
  ) {
    return this.replyCommentUseCase.execute(user, dto);
  }

  // PUT /comments/hide
  @Put("hide")
  async hideComment(
    @CurrentUserInfo() user: User,
    @Body() dto: HideCommentDto,
  ) {
    return this.hideCommentUseCase.execute(user, dto);
  }

  // DELETE /comments/:commentId
  @Delete(":commentId")
  async deleteComment(
    @CurrentUserInfo() user: User,
    @Param("commentId") commentId: string,
    @Query("channelId") channelId: string,
  ) {
    return this.deleteCommentUseCase.execute(user, { commentId, channelId });
  }
}
