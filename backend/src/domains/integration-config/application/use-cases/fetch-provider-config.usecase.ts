import { Injectable } from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { ConfigService } from "@nestjs/config";
import { firstValueFrom } from "rxjs";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { FetchProviderConfigDto } from "../dto/fetch-provider-config.dto";

interface GHNShop {
  shop_id: number;
  shop_name: string;
  phone: string;
  address: string;
}

interface GHNShopsResponse {
  code: number;
  message: string;
  data: GHNShop[];
}

@Injectable()
export class FetchProviderConfigUseCase {
  constructor(
    private readonly http: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async execute(dto: FetchProviderConfigDto): Promise<any> {
    switch (dto.provider) {
      case IntegrationProvider.GHN:
        return this.fetchGHNShops(dto.token);
      case IntegrationProvider.GHTK:
        // GHTK có thể có API để lấy thông tin shop/partner
        return { message: "GHTK config fetch not implemented yet" };
      case IntegrationProvider.VIETTEL_POST:
        return { message: "Viettel Post config fetch not implemented yet" };
      case IntegrationProvider.MISA:
        return { message: "MISA config fetch not implemented yet" };
      default:
        throw new Error(`Unsupported provider: ${dto.provider}`);
    }
  }

  private async fetchGHNShops(token: string): Promise<{ shops: Array<{ id: string; name: string; phone?: string; address?: string }> }> {
    const baseUrl =
      this.configService.get<string>("GHN_BASE_URL") ||
      "https://dev-online-gateway.ghn.vn";

    try {
      const response = await firstValueFrom(
        this.http.get<GHNShopsResponse>(
          `${baseUrl}/shiip/public-api/v2/shop/all`,
          {
            headers: {
              Token: token,
              "Content-Type": "application/json",
            },
          },
        ),
      );

      if (response.data.code === 200 && response.data.data) {
        return {
          shops: response.data.data.map((shop) => ({
            id: String(shop.shop_id),
            name: shop.shop_name,
            phone: shop.phone,
            address: shop.address,
          })),
        };
      }

      throw new Error(
        response.data.message || "Failed to fetch shops from GHN",
      );
    } catch (error: any) {
      if (error.response?.data) {
        throw new Error(
          error.response.data.message || "Failed to fetch shops from GHN",
        );
      }
      throw error;
    }
  }
}

