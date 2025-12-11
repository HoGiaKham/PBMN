import { Module, OnModuleInit } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { CacheModule } from "@nestjs/cache-manager";
import { SPXClient } from "./spx.client";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { GetConfigUseCase } from "./use-cases/get-config.usecase";
import { PrintLabelUseCase } from "./use-cases/print-label.usecase";
import { SPXShippingProvider } from "./spx.shipping-provider";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { AddressModule } from "src/domains/address/address.module";
import { IntegrationConfigModule } from "src/domains/integration-config/integration-config.module";

@Module({
  imports: [
    HttpModule,
    CacheModule.register(),
    AddressModule,
    IntegrationConfigModule,
  ],
  providers: [
    SPXClient,
    CreateOrderUseCase,
    CancelOrderUseCase,
    TrackingUseCase,
    CalculateFeeUseCase,
    GetConfigUseCase,
    PrintLabelUseCase,
    SPXShippingProvider,
  ],
  exports: [SPXShippingProvider],
})
export class SPXModule implements OnModuleInit {
  constructor(
    private readonly spxProvider: SPXShippingProvider,
    private readonly factory: ShippingProviderFactory,
  ) {}

  onModuleInit() {
    // Đăng ký SPX provider vào factory khi module khởi tạo
    this.factory.register(this.spxProvider);
  }
}
