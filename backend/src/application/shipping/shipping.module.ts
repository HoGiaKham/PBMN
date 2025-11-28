import { Module, Global } from "@nestjs/common";
import { ShippingProviderFactory } from "./factories/shipping-provider.factory";
import { IntegrationConfigModule } from "src/domains/integration-config/integration-config.module";

/**
 * Module chính cho Shipping
 * Quản lý factory và các providers
 * 
 * Để thêm provider mới:
 * 1. Tạo module mới trong integration/shipping/{provider-name}/
 * 2. Implement ShippingProviderPort
 * 3. Import module vào AppModule (sau ShippingModule)
 * 4. Provider sẽ tự động đăng ký vào factory thông qua OnModuleInit
 * 
 * Lưu ý: ShippingModule là @Global() nên ShippingProviderFactory
 * sẽ có sẵn trong tất cả các module khác
 */
@Global()
@Module({
  imports: [IntegrationConfigModule],
  providers: [ShippingProviderFactory],
  exports: [ShippingProviderFactory],
})
export class ShippingModule {}

