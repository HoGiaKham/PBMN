import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import {
  PrintLabelPayload,
  PrintLabelResult,
} from "src/application/shipping/ports/shipping-provider.port";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { ViettelPostConfig } from "src/domains/integration-config/domain/types/integration-config.types";
import { DataSource } from "typeorm";
import { VIETTEL_POST_API_ENDPOINTS } from "../constants/viettel-post-api.constants";
import { ViettelPostClient } from "../viettel-post.client";

@Injectable()
export class PrintLabelUseCase {
  constructor(
    private client: ViettelPostClient,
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

    const config = integration.config as ViettelPostConfig;

    if (!config?.token) {
      throw new Error("ViettelPost token is required in config");
    }

    // Call ViettelPost printing-code API
    const orderCodes = input.orders.map((order) => order.trackingCode);
    const expiryTime = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days from now

    const printResponse = await this.client.post(
      VIETTEL_POST_API_ENDPOINTS.PRINT_LABEL,
      {
        EXPIRY_TIME: expiryTime,
        ORDER_ARRAY: orderCodes,
      },
      config.token,
    );

    // Map response từ ViettelPost sang PrintLabelResult
    if (
      printResponse.status === 200 &&
      !printResponse.error &&
      printResponse.message
    ) {
      return {
        labelData: printResponse.message,
        raw: printResponse,
      };
    }

    throw new Error(
      printResponse.message || "Failed to get print label from ViettelPost",
    );
  }
}
