import { Injectable, Inject } from "@nestjs/common";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Cache } from "cache-manager";
import { GHTKClient } from "../ghtk.client";
import { ConfigResult } from "src/application/shipping/ports/results/config.result";
import { GHTK_API_ENDPOINTS } from "../constants/ghtk-api.constants";

export interface GHTKPickAddressesResponse {
  success: boolean;
  message: string;
  data: Array<{
    pick_address_id: string;
    address: string;
    pick_tel: string;
    pick_name: string;
  }>;
}

@Injectable()
export class GetConfigUseCase {
  constructor(
    private readonly client: GHTKClient,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async execute(dto: { token: string }): Promise<ConfigResult> {
    // Cache key based on first 10 chars of token
    const cacheKey = `ghtk:config:${dto.token.substring(0, 10)}`;
    
    // Try to get from cache
    const cached = await this.cacheManager.get<ConfigResult>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const response = await this.client.request({
        url: GHTK_API_ENDPOINTS.GET_PICK_ADDRESSES,
        method: "GET",
        metadata: { token: dto.token },
      }) as GHTKPickAddressesResponse;
 
      if (response.success && response.data) {
        const result: ConfigResult = {
          shops: response.data.map((addr) => ({
            id: addr.pick_address_id,
            name: addr.pick_name,
            phone: addr.pick_tel,
            address: addr.address,
            wardId: "", // GHTK không có ward riêng, dùng full address
            districtId: "", // GHTK không có district riêng, dùng full address
            provinceId: "", // GHTK không có province riêng, dùng full address
            status: 1,
          }))
        };

        // Cache for 10 minutes
        await this.cacheManager.set(cacheKey, result, 1000 * 60 * 10);
        return result;
      }

      throw new Error(response.message || "Failed to fetch GHTK config");
    } catch (error: any) {
      if (error.response?.data) {
        throw new Error(
          error.response.data.message || "Failed to fetch GHTK config",
        );
      }
      throw error;
    }
  }
}

