import { Injectable, Inject } from "@nestjs/common";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Cache } from "cache-manager";
import { GHNClient } from "../ghn.client";
import { ConfigResult } from "src/application/shipping/ports/results/config.result";
import { GHN_API_ENDPOINTS } from "../constants/ghn-api.constants";

export interface GHNShopsResponse {
  code: number;
  message: string;
  data: {
    last_offset: number;
    shops: Array<{
      _id: number;
      name: string;
      phone: string;
      address?: string;
      ward_code: string;
      district_id: number;
      status: number;
    }>;
  };
}

@Injectable()
export class GetConfigUseCase {
  constructor(
    private readonly client: GHNClient,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async execute(dto: { token: string }): Promise<ConfigResult> {
    // Cache key based on first 10 chars of token
    const cacheKey = `ghn:config:${dto.token.substring(0, 10)}`;

    // Try to get from cache
    const cached = await this.cacheManager.get<ConfigResult>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const response = (await this.client.get(GHN_API_ENDPOINTS.GET_SHOPS, {
        token: dto.token,
        shopId: "",
      })) as GHNShopsResponse;

      if (response.code === 200 && response.data) {
        const result: ConfigResult = {
          shops: response.data.shops
            .filter((shop) => shop.status === 1)
            .map((shop) => ({
              id: String(shop._id),
              name: shop.name,
              phone: shop.phone,
              address: shop.address,
              wardId: String(shop.ward_code),
              districtId: String(shop.district_id),
              status: shop.status,
            })),
        };

        // Cache for 10 minutes
        await this.cacheManager.set(cacheKey, result, 1000 * 60 * 10);
        return result;
      }

      throw new Error(response.message || "Failed to fetch GHN config");
    } catch (error: any) {
      if (error.response?.data) {
        throw new Error(
          error.response.data.message || "Failed to fetch GHN config",
        );
      }
      throw error;
    }
  }
}
