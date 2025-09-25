import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { WebhookLog } from "./entities/webhook-log.entity";
import { WebhookController } from "./webhook.controller";
import { WebhookService } from "./webhook.service";

@Module({
  imports: [TypeOrmModule.forFeature([WebhookLog]), ProducersModule],
  providers: [WebhookService],
  controllers: [WebhookController],
  exports: [WebhookService],
})
export class WebhookModule {}
