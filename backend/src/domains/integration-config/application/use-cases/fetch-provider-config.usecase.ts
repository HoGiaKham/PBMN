import { HttpService } from "@nestjs/axios";
import { Injectable } from "@nestjs/common";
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
  data: { last_offset: number, shops: GHNShop[] };
}

@Injectable()
export class FetchProviderConfigUseCase {
  constructor(
    private readonly http: HttpService,
    private readonly configService: ConfigService,
  ) { }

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
    const baseUrl = this.configService.get<string>("GHN_BASE_URL")
    if (!baseUrl) {
      throw new Error("GHN_BASE_URL is not set");
    }

    try {
      const response = await firstValueFrom(
        this.http.get<GHNShopsResponse>(
          `${baseUrl}/shiip/public-api/v2/shop/all`,
          {
            headers: {
              token: token,
              "Content-Type": "application/json",
            },
          },
        ),
      );
      console.log(response.data.code === 200, response.data.data);
      if (response.data.code === 200 && response.data.data) {
        return {
          shops: response.data.data.shops.map((shop) => ({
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

