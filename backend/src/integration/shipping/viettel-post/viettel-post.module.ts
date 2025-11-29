import { Module, OnModuleInit } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { ViettelPostClient } from "./viettel-post.client";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { ViettelPostShippingProvider } from "./viettel-post.shipping-provider";
import { ViettelPostGateway } from "./viettel-post.gateway";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";

@Module({
  imports: [HttpModule],
  providers: [
    ViettelPostClient,
    CreateOrderUseCase,
    CancelOrderUseCase,
    TrackingUseCase,
    CalculateFeeUseCase,
    ViettelPostShippingProvider,
    ViettelPostGateway,
  ],
  exports: [ViettelPostShippingProvider, ViettelPostGateway],
})
export class ViettelPostModule implements OnModuleInit {
  constructor(
    private readonly vtpProvider: ViettelPostShippingProvider,
    private readonly factory: ShippingProviderFactory,
  ) {}

  onModuleInit() {
    // Đăng ký ViettelPost provider vào factory khi module khởi tạo
    this.factory.register(this.vtpProvider);
  }
}

