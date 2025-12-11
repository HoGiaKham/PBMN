import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import {
  PrintLabelPayload,
  PrintLabelResult,
} from "src/application/shipping/ports/shipping-provider.port";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { DataSource } from "typeorm";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { GHTKClient } from "../ghtk.client";
import { GHTK_API_ENDPOINTS } from "../constants/ghtk-api.constants";
import { GHTKConfig } from "src/domains/integration-config/domain/types/integration-config.types";

@Injectable()
export class PrintLabelUseCase {
  constructor(
    private client: GHTKClient,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async execute(input: PrintLabelPayload): Promise<PrintLabelResult> {
    if (!input.orders || input.orders.length === 0) {
      throw new Error("Orders array is required and cannot be empty");
    }

    // Lấy config từ order đầu tiên (tất cả orders phải cùng config)
    const firstOrder = input.orders[0];
    const configRepo = this.dataSource.getRepository(IntegrationConfigEntity);
    const config = await configRepo.findOne({
      where: { id: firstOrder.configId },
    });

    if (!config) {
      throw new Error(
        `Integration config with id ${firstOrder.configId} not found`,
      );
    }

    if (!config.config?.token) {
      throw new Error("GHTK token is required in config");
    }
    console.log("config", config.config as GHTKConfig);

    // GHTK API để lấy link in mã vận đơn
    // Endpoint: /services/label/{orderCode}
    // API trả về PDF stream (content-type: application/pdf)
    // Tạo array các promises - mỗi orderCode một request
    const orderCodes = input.orders.map((order) => order.trackingCode);

    const requests = orderCodes.map((orderCode) =>
      this.client.request({
        url: `${GHTK_API_ENDPOINTS.PRINT_LABEL}/${orderCode}`,
        method: "GET",
        responseType: "arraybuffer", // Xử lý binary PDF response
        metadata: {
          token: config.config.token,
          partnerCode: (config.config as GHTKConfig).partnerCode,
        },
      }),
    );

    // Await tất cả requests
    const responses = await Promise.all(requests);

    // Xử lý binary PDF responses
    // Convert PDF buffer thành base64 để trả về
    for (let i = 0; i < responses.length; i++) {
      const response = responses[i];
      const orderCode = orderCodes[i];

      // Log response để debug
      console.log(
        `\n--- Response ${i + 1}/${responses.length} for order ${orderCode} ---`,
      );
      console.log("Response type:", typeof response);
      console.log("Has data:", !!response.data);
      console.log("Data type:", response.data ? typeof response.data : "N/A");
      console.log(
        "Is Buffer:",
        response.data ? Buffer.isBuffer(response.data) : false,
      );
      console.log(
        "Headers:",
        response.headers ? JSON.stringify(response.headers, null, 2) : "N/A",
      );

      // Kiểm tra nếu response có data (PDF buffer)
      if (response.data) {
        // Convert PDF buffer/arraybuffer thành base64
        let pdfBuffer: Buffer;

        if (Buffer.isBuffer(response.data)) {
          pdfBuffer = response.data;
        } else if (response.data instanceof ArrayBuffer) {
          pdfBuffer = Buffer.from(response.data);
        } else if (typeof response.data === "string") {
          // Nếu là string, có thể đã là base64 hoặc cần convert
          pdfBuffer = Buffer.from(response.data, "base64");
        } else {
          console.error(
            `Unexpected data type for order ${orderCode}:`,
            typeof response.data,
          );
          continue;
        }

        // Convert PDF buffer thành base64
        const pdfBase64 = pdfBuffer.toString("base64");

        // Lấy filename từ content-disposition header nếu có
        const contentDisposition =
          response.headers?.["content-disposition"] ||
          response.headers?.["Content-Disposition"];
        let filename = `label_${orderCode}.pdf`;
        if (contentDisposition) {
          const filenameMatch =
            contentDisposition.match(/filename="?([^"]+)"?/);
          if (filenameMatch) {
            filename = filenameMatch[1];
          }
        }

        const contentType =
          response.headers?.["content-type"] ||
          response.headers?.["Content-Type"] ||
          "application/pdf";

        console.log(`PDF received for order ${orderCode}:`, {
          size: pdfBuffer.length,
          filename,
          contentType,
          base64Length: pdfBase64.length,
        });

        return {
          labelData: pdfBase64, // Base64 encoded PDF
          labelUrl: `data:${contentType};base64,${pdfBase64}`, // Data URL để frontend có thể mở trực tiếp
          raw: {
            filename,
            size: pdfBuffer.length,
            contentType,
          },
          provider: ShippingProvider.GHTK,
        };
      }

      // Nếu response không phải binary, có thể là error response
      if (
        response.success === false ||
        (typeof response === "object" && response.message)
      ) {
        console.error(`Error response for order ${orderCode}:`, response);
        continue;
      }
    }

    // Nếu không có response nào thành công, throw error
    throw new Error(
      "Failed to get print label from GHTK - No valid PDF response received",
    );
  }
}
