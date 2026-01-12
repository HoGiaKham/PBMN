import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { GHNProviderMetadata } from "src/application/shipping";
import {
  PrintLabelPayload,
  PrintLabelResult,
} from "src/application/shipping/ports/shipping-provider.port";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { ShippingConfigData } from "src/domains/integration-config/domain/types/integration-config.types";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { DataSource } from "typeorm";
import { GHN_API_ENDPOINTS } from "../constants/ghn-api.constants";
import { GHNClient } from "../ghn.client";

@Injectable()
export class PrintLabelUseCase {
  constructor(
    private client: GHNClient,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  async execute(input: PrintLabelPayload): Promise<PrintLabelResult> {
    if (!input.orders || input.orders.length === 0) {
      throw new Error("Orders array is required and cannot be empty");
    }

    // Lấy config từ order đầu tiên (tất cả orders phải cùng config)
    const firstOrder = input.orders[0];
    const configRepo = this.dataSource.getRepository(IntegrationConfigEntity);
    const integration = await configRepo.findOne({
      where: { id: firstOrder.configId },
    });

    if (!integration) {
      throw new Error(
        `Integration config with id ${firstOrder.configId} not found`,
      );
    }

    const config = integration.config as ShippingConfigData;

    if (!config?.token) {
      throw new Error("GHN token is required in config");
    }

    // GHN API để lấy link in mã vận đơn
    // Endpoint: /shiip/public-api/v2/printA4
    // Nhận mảng order_codes để in nhiều mã vận đơn cùng lúc
    const orderCodes = input.orders.map((order) => order.trackingCode);

    // Lấy token để in mã vận đơn
    const genToken = await this.client.post(
      GHN_API_ENDPOINTS.GEN_TOKEN,
      { order_codes: orderCodes },
      { token: config.token } as GHNProviderMetadata,
    );

    if (genToken.code !== 200 || !genToken.data?.token) {
      throw new Error(genToken.message || "Failed to get token from GHN");
    }

    const token = genToken.data.token;

    return {
      labelUrl: `${this.client.getBaseUrl()}${GHN_API_ENDPOINTS.PRINT_LABEL_80}?token=${token}`,
      provider: ShippingProvider.GHN,
    };
  }
}
