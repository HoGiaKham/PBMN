import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WebhookLog } from "./entities/webhook-log.entity";
import { FacebookProducer } from "src/interfaces/queue/producers/facebook.producer";

@Injectable()
export class WebhookService {
  constructor(
    @InjectRepository(WebhookLog)
    private readonly repo: Repository<WebhookLog>,
    private readonly producer: FacebookProducer,
  ) {}

  async handleWebhook(source: string, payload: any) {
    return await this.producer.enqueueWebhook({ source, payload });
  }

  async handleWebhookLog(source: string, payload: any, event?: string) {
    const log = this.repo.create({ source, event, payload });
    await this.repo.save(log);

    return log;
  }
}
