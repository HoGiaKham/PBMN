import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { ConfigurableShippingProviderAdapter } from "../adapters/configurable-shipping-provider.adapter";
import { ShippingProviderPort } from "../ports/shipping-provider.port";

/**
 * Factory để quản lý và lấy các shipping providers
 * Sử dụng Strategy Pattern để hỗ trợ nhiều đơn vị vận chuyển
 * Tự động wrap providers với adapter để lấy config từ database
 */
@Injectable()
export class ShippingProviderFactory {
  private baseProviders: Map<string, ShippingProviderPort> = new Map();
  private wrappedProviders: Map<string, ShippingProviderPort> = new Map();

  constructor(
    @Inject(IntegrationConfigRepositoryToken)
    private readonly configRepository: IIntegrationConfigRepository,
  ) {}

  /**
   * Đăng ký một provider (base provider, chưa có config)
   */
  register(provider: ShippingProviderPort): void {
    this.baseProviders.set(provider.code, provider);
  }

  /**
   * Lấy provider với config từ database (wrapped với adapter)
   */
  private getWrappedProvider(code: string): ShippingProviderPort {
    // Check if already wrapped
    if (this.wrappedProviders.has(code)) {
      return this.wrappedProviders.get(code)!;
    }

    // Get base provider
    const baseProvider = this.baseProviders.get(code);
    if (!baseProvider) {
      throw new Error(
        `Shipping provider with code "${code}" is not registered`,
      );
    }

    // Wrap with adapter
    const wrapped = new ConfigurableShippingProviderAdapter(
      baseProvider,
      this.configRepository,
    );

    this.wrappedProviders.set(code, wrapped);
    return wrapped;
  }

  /**
   * Lấy provider theo code
   */
  getProvider(code: string): ShippingProviderPort {
    // Map code to enum
    const enumMap: Record<string, ShippingProvider> = {
      ghn: ShippingProvider.GHN,
      ghtk: ShippingProvider.GHTK,
      viettel_post: ShippingProvider.VIETTEL_POST,
    };

    return this.getWrappedProvider(code);
  }

  /**
   * Lấy provider theo enum ShippingProvider
   */
  getProviderByEnum(provider: ShippingProvider): ShippingProviderPort {
    // Map enum value to provider code
    const codeMap: Record<ShippingProvider, string> = {
      [ShippingProvider.GHN]: "ghn",
      [ShippingProvider.GHTK]: "ghtk",
      [ShippingProvider.VIETTEL_POST]: "viettel_post",
    };

    const code = codeMap[provider];
    if (!code) {
      throw new Error(`No provider code mapped for ${provider}`);
    }

    return this.getWrappedProvider(code);
  }

  /**
   * Kiểm tra provider có tồn tại không
   */
  hasProvider(code: string): boolean {
    return this.baseProviders.has(code);
  }

  /**
   * Lấy danh sách tất cả providers đã đăng ký (base providers)
   */
  getAllProviders(): ShippingProviderPort[] {
    return Array.from(this.baseProviders.values());
  }
}

