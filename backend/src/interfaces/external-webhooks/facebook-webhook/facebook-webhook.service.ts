import { Injectable, Logger } from "@nestjs/common";
import { WebhookService } from "src/domains/webhook/webhook.service";

@Injectable()
export class FacebookWebhookService {
  private readonly logger = new Logger(FacebookWebhookService.name);
  constructor(private webhookService: WebhookService) {}

  async handleWebhook(payload: any) {
    // this.logger.debug("New message received:", payload);

    return await this.webhookService.handleWebhook("facebook", payload);
  }
}
