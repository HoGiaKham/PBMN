import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { PrintLabelPayload, PrintLabelResult } from "src/application/shipping/ports/shipping-provider.port";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { DataSource } from "typeorm";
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
    const config = await configRepo.findOne({ where: { id: firstOrder.configId } });

    if (!config) {
      throw new Error(`Integration config with id ${firstOrder.configId} not found`);
    }

    if (!config.config?.token) {
      throw new Error("ViettelPost token is required in config");
    }

    // ViettelPost API để lấy link in mã vận đơn
    // Endpoint: /api/v1/order/print
    // ViettelPost hỗ trợ in nhiều mã vận đơn bằng cách truyền nhiều order_code
    const orderCodes = input.orders.map(order => order.trackingCode).join(",");

    const response = await this.client.get(
      `/api/v1/order/print?order_code=${orderCodes}`,
      config.config.token,
    );

    // Map response từ ViettelPost sang PrintLabelResult
    if (response.success && response.url) {
      return {
        labelUrl: response.url,
        raw: response,
      };
    }

    throw new Error(
      response.message || "Failed to get print label from ViettelPost",
    );
  }
}

