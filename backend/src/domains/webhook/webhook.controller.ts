import { Body, Controller, Post } from "@nestjs/common";
import { GetWebhookLogsDto } from "./dto/get-webhook-logs.dto";
import { WebhookService } from "./webhook.service";

@Controller("webhook")
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  /**
   * GET /webhook/logs?page=1&limit=20&source=facebook&event=ad_account_update&search=keyword
   */
  @Post("logs")
  async getLogs(@Body() body: GetWebhookLogsDto) {
    const { page, limit, source, event, events, search } = body;
    return this.webhookService.getWebhookLogs(page, limit, {
      source,
      event,
      events,
      search,
    });
  }
}
