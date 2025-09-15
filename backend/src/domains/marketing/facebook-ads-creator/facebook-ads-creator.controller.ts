import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookAdsCreatorService } from "./facebook-ads-creator.service";
import { CreateBatchDto } from "./dto/create-batch.dto";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";

@UseGuards(JwtAuthGuard)
@Controller("facebook/ads-creator")
export class FacebookAdsCreatorController {
  constructor(private readonly service: FacebookAdsCreatorService) {}

  /** Tạo batch + jobs (enqueue sẽ làm sau) */
  @Post("batches")
  async createBatch(
    @CurrentUserId() userId: number,
    @Body() dto: CreateBatchDto,
  ) {
    // giả định userId có từ JwtAuthGuard
    return this.service.createBatch(userId, dto);
  }

  /** Xem batch + jobs */
  @Get("batches/:id")
  async getBatch(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.service.getBatch(userId, id);
  }

  /** Xem log của 1 job */
  @Get("jobs/:id/logs")
  async getJobLogs(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.service.getJobLogs(userId, id);
  }

  /** Retry thủ công 1 job (enqueue sẽ gắn sau) */
  @Post("jobs/:id/retry")
  async retryJob(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.service.retryJob(userId, id);
  }
}
