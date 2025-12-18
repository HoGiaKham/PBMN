import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { WebhookModule } from "src/domains/webhook/webhook.module";
import { OrdersModule } from "src/domains/orders/orders.module";
import {
  PREFIX_QUEUE,
  WEBHOOK_QUEUE_CONNECTION,
} from "src/shared/value-objects/queue.constants";
import { QueueConfigs } from "./configs/queue.config";
import { FacebookActionsModule } from "./processors/facebook/facebook-actions/facebook-actions.module";
import { FacebookWebhookHandler } from "./processors/facebook/facebook-webhook.handler";
import { FacebookWebhookDispatcherProcessor } from "./processors/webhook-facebook-dispatcher.processor";
import { ShippingWebhookDispatcherProcessor } from "./processors/webhook-shipping-dispatcher.processor";
import { GHNWebhookHandler } from "./processors/ghn/ghn-webhook.handler";
import { GHNActionsModule } from "./processors/ghn/ghn-actions/ghn-actions.module";
import { GHTKWebhookHandler } from "./processors/ghtk/ghtk-webhook.handler";
import { SPXWebhookHandler } from "./processors/spx/spx-webhook.handler";
import { ViettelPostWebhookHandler } from "./processors/viettel-post/viettel-post-webhook.handler";
import { WebhookProducersModule } from "./producers/webhook-producers.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { JobWebhookRegistry } from "./registry/job-registry.service";
import { ShippingWebhookHandlerService } from "./services/shipping-webhook-handler.service";

@Module({
  imports: [
    BullModule.forRootAsync(WEBHOOK_QUEUE_CONNECTION, {
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return {
          connection: {
            host: config.get("REDIS_WEBHOOK_HOST"),
            port: config.get<number>("REDIS_WEBHOOK_PORT"),
            password: config.get("REDIS_WEBHOOK_PASSWORD"),
            configKey: WEBHOOK_QUEUE_CONNECTION,
            defaultJobOptions: {
              removeOnComplete: true,
              removeOnFail: true,
            },
          },
          prefix: PREFIX_QUEUE,
        };
      },
    }),
    BullModule.registerQueue(...QueueConfigs),
    FacebookActionsModule,
    GHNActionsModule,
    WebhookModule,
    WebhookProducersModule,
    OrdersModule,
    ProducersModule,
  ],
  providers: [
    JobWebhookRegistry,
    ShippingWebhookHandlerService,
    FacebookWebhookHandler,
    FacebookWebhookDispatcherProcessor,
    ShippingWebhookDispatcherProcessor,
    GHNWebhookHandler,
    GHTKWebhookHandler,
    SPXWebhookHandler,
    ViettelPostWebhookHandler,
  ],
  exports: [ShippingWebhookHandlerService],
})
export class WebhookQueueModule {
  constructor(
    private readonly registry: JobWebhookRegistry,
    facebookWebhookHandler: FacebookWebhookHandler,
    ghnWebhookHandler: GHNWebhookHandler,
    ghtkWebhookHandler: GHTKWebhookHandler,
    spxWebhookHandler: SPXWebhookHandler,
    viettelPostWebhookHandler: ViettelPostWebhookHandler,
  ) {
    this.registry.register(facebookWebhookHandler);
    this.registry.register(ghnWebhookHandler);
    this.registry.register(ghtkWebhookHandler);
    this.registry.register(spxWebhookHandler);
    this.registry.register(viettelPostWebhookHandler);
  }
}
