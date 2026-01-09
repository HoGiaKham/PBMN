import { Injectable } from "@nestjs/common";
import { AccountingProvider } from "src/shared/enums/integration.enums";
import { ConfigurableAccountingProviderAdapter } from "../adapters/configurable-accounting-provider.adapter";
import { AccountingProviderPort } from "../ports/accounting-provider.port";

/**
 * Factory để quản lý và lấy các Accounting providers
 * Sử dụng Strategy Pattern để hỗ trợ nhiều đơn vị vận chuyển
 * Tự động wrap providers với adapter để lấy config từ database
 */
@Injectable()
export class AccountingProviderFactory {
  private baseProviders: Map<AccountingProvider, AccountingProviderPort> = new Map();
  private wrappedProviders: Map<AccountingProvider, AccountingProviderPort> = new Map();

  /**
   * Đăng ký một provider (base provider, chưa có config)
   */
  register(provider: AccountingProviderPort): void {
    this.baseProviders.set(provider.code, provider);
  }

  /**
   * Lấy provider với config từ database (wrapped với adapter)
   */
  private getWrappedProvider(code: AccountingProvider): AccountingProviderPort {
    // Check if already wrapped
    if (this.wrappedProviders.has(code)) {
      return this.wrappedProviders.get(code)!;
    }

    // Get base provider
    const baseProvider = this.baseProviders.get(code);
    if (!baseProvider) {
      throw new Error(
        `Accounting provider with code "${code}" is not registered`,
      );
    }

    // Wrap with adapter
    const wrapped = new ConfigurableAccountingProviderAdapter(baseProvider);

    this.wrappedProviders.set(code, wrapped);
    return wrapped;
  }

  /**
   * Lấy provider theo enum AccountingProvider
   * INTERNAL không cần provider implementation, return null
   */
  getProviderByEnum(provider: AccountingProvider): AccountingProviderPort {
    return this.getWrappedProvider(provider);
  }

  /**
   * Kiểm tra provider có tồn tại không
   */
  hasProvider(code: AccountingProvider): boolean {
    return this.baseProviders.has(code);
  }

  /**
   * Lấy danh sách tất cả providers đã đăng ký (base providers)
   */
  getAllProviders(): AccountingProviderPort[] {
    return Array.from(this.baseProviders.values());
  }
}
