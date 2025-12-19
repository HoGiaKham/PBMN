import { Body, Controller, Post } from "@nestjs/common";
import { GetWebhookLogsDto } from "../../application/dto/get-webhook-logs.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { WebhookLog } from "../../domain/models/webhook-log.model";
import { GetWebhookLogsUseCase } from "../../application/use-cases/get-webhook-logs.usecase";

@Controller("webhook")
export class WebhookController {
  constructor(private readonly getWebhookLogsUseCase: GetWebhookLogsUseCase) {}

  /**
   * GET /webhook/logs?page=1&limit=20&source=facebook&event=ad_account_update&search=keyword
   */
  @Post("logs")
  async getLogs(
    @Body() body: GetWebhookLogsDto,
  ): Promise<PaginatedResult<WebhookLog>> {
    return this.getWebhookLogsUseCase.execute(body);
  }
}
