import { Injectable, Inject } from "@nestjs/common";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Cache } from "cache-manager";
import { ViettelPostClient } from "../viettel-post.client";
import { ConfigResult } from "src/application/shipping/ports/results/config.result";
import { VIETTEL_POST_API_ENDPOINTS } from "../constants/viettel-post-api.constants";

export interface VTPInventoriesResponse {
  status: number;
  error: boolean;
  message: string;
  data: Array<{
    groupaddressId: number;
    cusId: number;
    name: string;
    phone: string;
    address: string;
    provinceId: number;
    districtId: number;
    wardsId: number;
  }>;
}

@Injectable()
export class GetConfigUseCase {
  constructor(
    private readonly client: ViettelPostClient,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async execute(dto: { token: string }): Promise<ConfigResult> {
    // Cache key based on first 10 chars of token
    const cacheKey = `vtp:config:${dto.token.substring(0, 10)}`;

    // Try to get from cache
    const cached = await this.cacheManager.get<ConfigResult>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const response = (await this.client.get(
        VIETTEL_POST_API_ENDPOINTS.GET_INVENTORIES,
        dto.token,
      )) as VTPInventoriesResponse;

      if (response.status === 200 && !response.error && response.data) {
        const result: ConfigResult = {
          shops: response.data.map((inv) => ({
            id: String(inv.groupaddressId),
            name: inv.name,
            phone: inv.phone,
            address: inv.address,
            wardId: String(inv.wardsId),
            districtId: String(inv.districtId),
            provinceId: String(inv.provinceId),
            status: 1, // VTP không trả về status, mặc định active
          })),
        };

        // Cache for 10 minutes
        await this.cacheManager.set(cacheKey, result, 1000 * 60 * 10);
        return result;
      }

      throw new Error(response.message || "Failed to fetch ViettelPost config");
    } catch (error: any) {
      if (error.response?.data) {
        throw new Error(
          error.response.data.message || "Failed to fetch ViettelPost config",
        );
      }
      throw error;
    }
  }
}
