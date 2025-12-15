import { Module } from "@nestjs/common";
import { OrdersModule } from "src/domains/orders/orders.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { GHNActionExecutorRegistry } from "./ghn-action-executor.registry";
import { GHNSwitchStatusExecutor } from "../ghn-action-executors/ghn-switch-status.executor";
import { GHNUpdateFeeExecutor } from "../ghn-action-executors/ghn-update-fee.executor";

@Module({
  imports: [OrdersModule, ProducersModule],
  providers: [
    GHNSwitchStatusExecutor,
    GHNUpdateFeeExecutor,
    GHNActionExecutorRegistry,
  ],
  exports: [GHNActionExecutorRegistry],
})
export class GHNActionsModule {}

