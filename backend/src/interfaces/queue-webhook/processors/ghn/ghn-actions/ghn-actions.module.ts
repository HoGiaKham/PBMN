import { Module, forwardRef } from "@nestjs/common";
import { OrdersModule } from "src/domains/orders/orders.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { GHNActionExecutorRegistry } from "./ghn-action-executor.registry";
import { GHNSwitchStatusExecutor } from "../ghn-action-executors/ghn-switch-status.executor";
import { GHNUpdateFeeExecutor } from "../ghn-action-executors/ghn-update-fee.executor";
import { WebhookQueueModule } from "../../../webhook-queue.module";

@Module({
  imports: [
    OrdersModule,
    ProducersModule,
    forwardRef(() => WebhookQueueModule),
  ],
  providers: [
    GHNSwitchStatusExecutor,
    GHNUpdateFeeExecutor,
    GHNActionExecutorRegistry,
  ],
  exports: [GHNActionExecutorRegistry],
})
export class GHNActionsModule {}

