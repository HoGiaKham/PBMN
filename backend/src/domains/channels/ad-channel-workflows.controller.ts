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

@UseGuards(JwtAuthGuard)
@Controller("ad-channel-workflows")
export class AdChannelWorkflowsController {
  constructor(
    private readonly adChannelWorkflowsService: AdChannelWorkflowsService,
  ) {}

  // Lấy danh sách workflow của 1 adChannel
  @Get(":channelId/workflows")
  async getWorkflowsForChannel(@Param("channelId") channelId: number) {
    console.log(123);
    return this.adChannelWorkflowsService.getWorkflowsForChannel(channelId);
  }

  // Gán workflow vào adChannel
  @Post(":channelId/workflows/:workflowId")
  async addWorkflowToChannel(
    @Param("channelId") channelId: number,
    @Param("workflowId") workflowId: number,
  ) {
    return this.adChannelWorkflowsService.addWorkflowToChannel(
      channelId,
      workflowId,
    );
  }

  // Gỡ workflow khỏi adChannel
  @Delete(":channelId/workflows/:workflowId")
  async removeWorkflowFromChannel(
    @Param("channelId") channelId: number,
    @Param("workflowId") workflowId: number,
  ) {
    return this.adChannelWorkflowsService.removeWorkflowFromChannel(
      channelId,
      workflowId,
    );
  }
}
