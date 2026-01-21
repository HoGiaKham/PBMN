import { Global, Module } from "@nestjs/common";
import { IntegrationConfigModule } from "src/domains/integration-config/integration-config.module";
import { AccountingProviderFactory } from "../factories/accounting-provider.factory";

/**
 * Module chính cho Accounting
 * Quản lý factory và các providers
 *
 * Để thêm provider mới:
 * 1. Tạo module mới trong integration/Accounting/{provider-name}/
 * 2. Implement AccountingProviderPort
 * 3. Import module vào AppModule (sau AccountingModule)
 * 4. Provider sẽ tự động đăng ký vào factory thông qua OnModuleInit
 *
 * Lưu ý: AccountingModule là @Global() nên AccountingProviderFactory
 * sẽ có sẵn trong tất cả các module khác
 */
@Global()
@Module({
  imports: [IntegrationConfigModule],
  providers: [AccountingProviderFactory],
  exports: [AccountingProviderFactory],
})
export class AccountingModule { }
