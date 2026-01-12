import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { PDFDocument } from "pdf-lib";
import {
  PrintLabelPayload,
  PrintLabelResult,
} from "src/application/shipping/ports/shipping-provider.port";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { GHTKConfig } from "src/domains/integration-config/domain/types/integration-config.types";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { DataSource } from "typeorm";
import { GHTK_API_ENDPOINTS } from "../constants/ghtk-api.constants";
import { GHTKClient } from "../ghtk.client";

@Injectable()
export class PrintLabelUseCase {
  constructor(
    private client: GHTKClient,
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

    const config = integration.config as GHTKConfig;

    if (!config?.token) {
      throw new Error("GHTK token is required in config");
    }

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
          token: config.token,
          partnerCode: config.partnerCode,
        },
      }),
    );

    // Await tất cả requests
    const responses = await Promise.all(requests);

    // Xử lý binary PDF responses và merge thành 1 file nếu có nhiều orders
    const pdfBuffers: Buffer[] = [];
    const orderCodesForMerge: string[] = [];

    for (let i = 0; i < responses.length; i++) {
      const response = responses[i];
      const orderCode = orderCodes[i];

      // Kiểm tra nếu response có data (PDF buffer)
      if (response.data) {
        // Convert PDF buffer/arraybuffer thành Buffer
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

        pdfBuffers.push(pdfBuffer);
        orderCodesForMerge.push(orderCode);
      } else {
        // Nếu response không phải binary, có thể là error response
        if (
          response.success === false ||
          (typeof response === "object" && response.message)
        ) {
          console.error(`Error response for order ${orderCode}:`, response);
        }
      }
    }

    // Nếu không có PDF nào thành công, throw error
    if (pdfBuffers.length === 0) {
      throw new Error(
        "Failed to get print label from GHTK - No valid PDF response received",
      );
    }

    // Nếu chỉ có 1 PDF, trả về đơn giản
    if (pdfBuffers.length === 1) {
      const pdfBase64 = pdfBuffers[0].toString("base64");
      const contentType = "application/pdf";
      const orderCode = orderCodesForMerge[0];

      return {
        labelData: pdfBase64,
        labelUrl: `data:${contentType};base64,${pdfBase64}`,
        raw: {
          filename: `label_${orderCode}.pdf`,
          size: pdfBuffers[0].length,
          contentType,
          orderCode,
        },
        provider: ShippingProvider.GHTK,
      };
    }

    // Nếu có nhiều PDFs, merge thành 1 file
    try {
      const mergedPdf = await PDFDocument.create();

      // Copy tất cả pages từ các PDFs vào merged PDF
      for (let i = 0; i < pdfBuffers.length; i++) {
        const pdfBuffer = pdfBuffers[i];
        const pdfDoc = await PDFDocument.load(pdfBuffer);
        const pages = await mergedPdf.copyPages(
          pdfDoc,
          pdfDoc.getPageIndices(),
        );
        pages.forEach((page) => mergedPdf.addPage(page));
      }

      // Convert merged PDF thành buffer và base64
      const mergedPdfBytes = await mergedPdf.save();
      const mergedPdfBuffer = Buffer.from(mergedPdfBytes);
      const mergedPdfBase64 = mergedPdfBuffer.toString("base64");
      const contentType = "application/pdf";

      return {
        labelData: mergedPdfBase64,
        labelUrl: `data:${contentType};base64,${mergedPdfBase64}`,
        raw: {
          filename: `labels_${orderCodesForMerge.join("_")}.pdf`,
          size: mergedPdfBuffer.length,
          contentType,
          orderCodes: orderCodesForMerge, // Lưu danh sách order codes đã merge
        },
        provider: ShippingProvider.GHTK,
      };
    } catch (error) {
      console.error("Error merging PDFs:", error);
      throw new Error(
        "Failed to merge PDFs: " +
        (error instanceof Error ? error.message : String(error)),
      );
    }
  }
}
