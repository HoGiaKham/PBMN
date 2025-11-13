import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { GetFacebookInsightsDto } from "./dto/get-insights.dto";
import { FacebookInsightsService } from "./facebook-insights.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/insights")
export class FacebookInsightsController {
  constructor(private readonly insights: FacebookInsightsService) {}

  @Post()
  async get(
    @CurrentUserId() userId: string,
    @Body() payload: GetFacebookInsightsDto,
  ) {
    return this.insights.getInsights(userId, payload);
  }
}
