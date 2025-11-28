import { Module, OnModuleInit } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { GHNClient } from "./ghn.client";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { GHNShippingProvider } from "./ghn.shipping-provider";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";

@Module({
  imports: [HttpModule],
  providers: [
    GHNClient,
    CreateOrderUseCase,
    CancelOrderUseCase,
    TrackingUseCase,
    CalculateFeeUseCase,
    GHNShippingProvider,
  ],
  exports: [GHNShippingProvider],
})
export class GHNModule implements OnModuleInit {
  constructor(
    private readonly ghnProvider: GHNShippingProvider,
    private readonly factory: ShippingProviderFactory,
  ) {}

  onModuleInit() {
    // Đăng ký GHN provider vào factory khi module khởi tạo
    this.factory.register(this.ghnProvider);
  }
}

