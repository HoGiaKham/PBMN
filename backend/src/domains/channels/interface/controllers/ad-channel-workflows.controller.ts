import {
  Controller,
  Get,
  Param,
  Post,
  Delete,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { GetWorkflowsForAdChannelUseCase } from "../../application/use-cases/get-workflows-for-ad-channel.usecase";
import { AddWorkflowToAdChannelUseCase } from "../../application/use-cases/add-workflow-to-ad-channel.usecase";
import { RemoveWorkflowFromAdChannelUseCase } from "../../application/use-cases/remove-workflow-from-ad-channel.usecase";

@UseGuards(JwtAuthGuard)
@Controller("ad-channel-workflows")
export class AdChannelWorkflowsController {
  constructor(
    private readonly getWorkflowsForAdChannelUseCase: GetWorkflowsForAdChannelUseCase,
    private readonly addWorkflowToAdChannelUseCase: AddWorkflowToAdChannelUseCase,
    private readonly removeWorkflowFromAdChannelUseCase: RemoveWorkflowFromAdChannelUseCase,
  ) {}

  // Lấy danh sách workflow của 1 adChannel
  @Get(":channelId/workflows")
  async getWorkflowsForChannel(
    @CurrentUserId() userId: string,
    @Param("channelId") channelId: string,
  ) {
    return this.getWorkflowsForAdChannelUseCase.execute(userId, channelId);
  }

  // Gán workflow vào adChannel
  @Post(":channelId/workflows/:workflowId")
  async addWorkflowToChannel(
    @CurrentUserId() userId: string,
    @Param("channelId") channelId: string,
    @Param("workflowId") workflowId: string,
  ) {
    return this.addWorkflowToAdChannelUseCase.execute(
      userId,
      channelId,
      workflowId,
    );
  }

  // Gỡ workflow khỏi adChannel
  @Delete(":channelId/workflows/:workflowId")
  async removeWorkflowFromChannel(
    @CurrentUserId() userId: string,
    @Param("channelId") channelId: string,
    @Param("workflowId") workflowId: string,
  ) {
    return this.removeWorkflowFromAdChannelUseCase.execute(
      userId,
      channelId,
      workflowId,
    );
  }
}
