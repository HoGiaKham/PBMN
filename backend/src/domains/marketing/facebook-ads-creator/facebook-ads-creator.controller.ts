import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookAdsCreatorService } from "./facebook-ads-creator.service";
import { CreateBatchDto } from "./dto/create-batch.dto";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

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

  @Get("batches")
  async getBatches(
    @CurrentUserId() userId: number,
    @Query() query: PaginatedQuery,
  ) {
    return this.service.getBatches(userId, query);
  }

  /** Xem batch + jobs + job-logs */
  @Get("batches/:id")
  async getBatch(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.service.getBatch(userId, id);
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
