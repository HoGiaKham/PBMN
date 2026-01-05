import { HttpModule } from "@nestjs/axios";
import { CacheModule } from "@nestjs/cache-manager";
import { Module, OnModuleInit } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { IntegrationConfigModule } from "src/domains/integration-config/integration-config.module";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { GetConfigUseCase } from "./use-cases/get-config.usecase";
import { PrintLabelUseCase } from "./use-cases/print-label.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { ValidateShipmentUseCase } from "./use-cases/validate-shipment.usecase";
import { ViettelPostClient } from "./viettel-post.client";
import { ViettelPostGateway } from "./viettel-post.gateway";
import { ViettelPostShippingProvider } from "./viettel-post.shipping-provider";

@Module({
  imports: [HttpModule, CacheModule.register(), IntegrationConfigModule],
  providers: [
    ViettelPostClient,
    CreateOrderUseCase,
    CancelOrderUseCase,
    TrackingUseCase,
    CalculateFeeUseCase,
    GetConfigUseCase,
    PrintLabelUseCase,
    ValidateShipmentUseCase,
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
