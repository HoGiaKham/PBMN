import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { AdActionLogService } from "./ad-action-log.service";
import { GetAdActionLogsDto } from "./dto/get-ad-action-logs.dto";

@UseGuards(JwtAuthGuard)
@Controller("facebook/ad-actions")
export class FacebookAdActionController {
  constructor(private readonly adActionLogService: AdActionLogService) {}

  @Get("logs")
  async getLogs(@Query() query: GetAdActionLogsDto) {
    return this.adActionLogService.getLogs(query);
  }
}
