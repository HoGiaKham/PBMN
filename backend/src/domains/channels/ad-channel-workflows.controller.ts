import {
  Controller,
  Get,
  Param,
  Post,
  Delete,
  UseGuards,
  Body,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { AdChannelWorkflowsService } from "./ad-channel-workflows.service";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";

@UseGuards(JwtAuthGuard)
@Controller("ad-channel-workflows")
export class AdChannelWorkflowsController {
  constructor(
    private readonly adChannelWorkflowsService: AdChannelWorkflowsService,
  ) {}

  // Lấy danh sách workflow của 1 adChannel
  @Get(":channelId/workflows")
  async getWorkflowsForChannel(
    @CurrentUserId() userId: string,
    @Param("channelId") channelId: string,
  ) {
    return this.adChannelWorkflowsService.getWorkflowsForChannel(
      userId,
      channelId,
    );
  }

  // Gán workflow vào adChannel
  @Post(":channelId/workflows/:workflowId")
  async addWorkflowToChannel(
    @CurrentUserId() userId: string,
    @Param("channelId") channelId: string,
    @Param("workflowId") workflowId: string,
  ) {
    return this.adChannelWorkflowsService.addWorkflowToChannel(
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
    return this.adChannelWorkflowsService.removeWorkflowFromChannel(
      userId,
      channelId,
      workflowId,
    );
  }
}
