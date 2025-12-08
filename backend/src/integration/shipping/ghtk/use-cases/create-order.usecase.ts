import { Inject, Injectable } from "@nestjs/common";
import { GHTKClient } from "../ghtk.client";
import { CreateOrderDto } from "../dtos/create-order.dto";
import { CreateOrderMapper } from "../mappers/create-order.mapper";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";
import { GHTK_API_ENDPOINTS } from "../constants/ghtk-api.constants";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { GHTKConfig } from "src/domains/integration-config/domain/types/integration-config.types";

@Injectable()
export class CreateOrderUseCase {
  constructor(
    private client: GHTKClient,
    @Inject(IntegrationConfigRepositoryToken)
    private integrationConfigRepository: IIntegrationConfigRepository,
  ) { }

  /**
   * Response từ API GHTK khi tạo đơn hàng thành công
   * 
   * @example
   * {
   *   "success": true,
   *   "message": "Các đơn hàng đã được add vào hệ thống GHTK thành công. Thông tin đơn hàng thành công được trả về trong trường success_orders.",
   *   "order": {
   *     "partner_id": "019af9bd-7486-74be-0580-c5268bbdf2e1",
   *     "label": "S21178843.MN13-12-V31.1259928090",
   *     "area": 3,
   *     "fee": 40000,
   *     "insurance_fee": 0,
   *     "estimated_pick_time": "Sáng 2025-12-08",
   *     "estimated_deliver_time": "Sáng 2025-12-09",
   *     "products": [],
   *     "status_id": 2,
   *     "tracking_id": 1259928090,
   *     "sorting_code": "MN13-12-V31",
   *     "date_to_delay_pick": "2025-12-08 01:07:03",
   *     "pick_work_shift": 1,
   *     "date_to_delay_deliver": "2025-12-09 00:00:00",
   *     "deliver_work_shift": 1,
   *     "pkg_draft_id": 0,
   *     "package_id": "6935bb40-5a30-465e-99d3-450f0aea7de6",
   *     "cost_id": null,
   *     "is_xfast": 0
   *   },
   *   "warning_message": ""
   * }
   */
  async execute(input: CreateOrderDto): Promise<ShipmentResult> {
    // 1. Get config using configId
    if (!input.configId) {
      throw new Error("Config ID is required");
    }

    const integrationConfig = await this.integrationConfigRepository.findById(input.configId);
    if (!integrationConfig) {
      throw new Error(`Integration config with id ${input.configId} not found`);
    }

    // 2. Extract token from config
    const partnerCode = (integrationConfig.config as GHTKConfig).partnerCode;
    const token = integrationConfig.config.token;

    if (!partnerCode || !token) {
      throw new Error("Partner code and token are required");
    }

    // Map payload - GHTK sử dụng names (tên) cho addresses
    // providerProvinceId, providerDistrictId, providerWardId từ frontend đã là names
    const payload = CreateOrderMapper.toGHTK({ ...input });
    const response = await this.client.request({
      url: GHTK_API_ENDPOINTS.CREATE_ORDER,
      method: "POST",
      body: payload,
      metadata: { token, partnerCode },
    });

    console.log("response", response);

    if (response.success && response.order?.tracking_id) {
      return {
        trackingCode: response.order.tracking_id,
        fee: response.order.fee,
        raw: response,
      };
    }

    throw new Error(
      response.message || "Failed to create shipment in GHTK",
    );
  }
}
