import { Controller, Get, Query } from "@nestjs/common";
import { WebhookService } from "./webhook.service";
import { GetWebhookLogsDto } from "./dto/get-webhook-logs.dto";

@Controller("webhook")
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  /**
   * GET /webhook/logs?page=1&limit=20&source=facebook&event=ad_account_update
   */
  @Get("logs")
  async getLogs(@Query() query: GetWebhookLogsDto) {
    const { page, limit, source, event } = query;
    return this.webhookService.getWebhookLogs(page, limit, { source, event });
  }
}
