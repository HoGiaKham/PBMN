import { HttpModule } from "@nestjs/axios";
import { CacheModule } from "@nestjs/cache-manager";
import { Module, OnModuleInit } from "@nestjs/common";
import { AccountingProviderFactory } from "src/application/accouting/factories/accounting-provider.factory";
import { IntegrationConfigModule } from "src/domains/integration-config/integration-config.module";
import { MisaAccountingProvider } from "./misa.accounting-provider";
import { MisaClient } from "./misa.client";
import { ValidateUseCase } from "./use-cases/validate.usecase";
import { SendVatInvoicesUseCase } from "./use-cases/send-vat-invoices.usecase";

@Module({
  imports: [
    HttpModule,
    CacheModule.register(),
    IntegrationConfigModule,
  ],
  providers: [
    MisaClient,
    ValidateUseCase,
    SendVatInvoicesUseCase,
    MisaAccountingProvider,
  ],
  exports: [MisaAccountingProvider],
})
export class MisaAccountingModule implements OnModuleInit {
  constructor(
    private readonly provider: MisaAccountingProvider,
    private readonly factory: AccountingProviderFactory,
  ) { }

  onModuleInit() {
    // Đăng ký GHN provider vào factory khi module khởi tạo
    this.factory.register(this.provider);
  }
}
