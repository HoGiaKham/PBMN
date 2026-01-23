import { Injectable } from "@nestjs/common";
import { SendVatInvoicesPayload } from "src/application/accouting/ports/payloads";
import { SendVatInvoicesResult } from "src/application/accouting/ports/results";
import { ErrorCodes } from "src/common/exceptions/error-codes";
import { MISA_API_ENDPOINTS } from "../constants/misa-api.constants";
import { SendVatInvoicesToMisaMapper } from "../mappers/send-vat-invoices.mapper";
import { MisaClient } from "../misa.client";

@Injectable()
export class SendVatInvoicesUseCase {
  constructor(private client: MisaClient) { }

  async execute(input: SendVatInvoicesPayload): Promise<SendVatInvoicesResult> {
    try {
      // Sử dụng mapper để convert payload sang format MISA API
      const payload = SendVatInvoicesToMisaMapper.map(input);
      console.log(JSON.stringify(payload, null, 2));

      const config = input.config;
      // console.log(config.accessToken)
      console.log(config.taxCode)

      const response = await this.client.post({
        url: MISA_API_ENDPOINTS.SEND_VAT_INVOICES,
        body: payload,
        header: {
          TaxCode: config.taxCode,
          Authorization: `Bearer ${config.accessToken}`,
        },
      });

      console.log(response)

      if (response) {
        let rawData: any;

        // Xử lý response có thể là object hoặc string
        if (typeof response === 'string') {
          rawData = JSON.parse(response);
        } else if (response.data && typeof response.data === 'string') {
          rawData = JSON.parse(response.data);
        } else if (response.data && typeof response.data === 'object') {
          rawData = response.data;
        } else {
          rawData = response;
        }

        // Đảm bảo rawData là object và có thể iterate
        if (!rawData || typeof rawData !== 'object') {
          const orderIds = input.orders.map(order => order.orderId);
          return {
            success: false,
            results: orderIds.map(orderId => ({
              id: orderId,
              success: false,
              message: 'Phản hồi từ MISA API không hợp lệ',
              errorCode: ErrorCodes.OPERATION_FAILED,
            })),
          };
        }

        const results = Object.entries(rawData).map(
          ([orderId, value]: [string, any]) => {
            const isSuccess = value.Success === true || value.Success === 'true';

            return {
              id: orderId,
              success: isSuccess,
              message: isSuccess
                ? value.Message || value.message || 'Xuất hóa đơn thành công'
                : value.ErrorMessage || value.errorMessage || value.Message || value.message || 'Xuất hóa đơn thất bại',
              errorCode: isSuccess
                ? undefined
                : value.ErrorCode || value.errorCode || ErrorCodes.OPERATION_FAILED,
            };
          }
        );

        return {
          success: true,
          results: results,
        };
      }

      // Trường hợp không có response
      const orderIds = input.orders.map(order => order.orderId);
      return {
        success: false,
        results: orderIds.map(orderId => ({
          id: orderId,
          success: false,
          message: 'Không nhận được phản hồi từ MISA API',
          errorCode: ErrorCodes.OPERATION_FAILED,
        })),
      };
    } catch (error: any) {
      // Xử lý lỗi và return format chuẩn
      const errorMessage = error?.message || error?.response?.data?.message || 'Lỗi khi gọi MISA API';
      const errorCode = error?.response?.data?.errorCode || ErrorCodes.OPERATION_FAILED;

      const orderIds = input.orders.map(order => order.orderId);
      return {
        success: false,
        results: orderIds.map(orderId => ({
          id: orderId,
          success: false,
          message: errorMessage,
          errorCode: errorCode,
        })),
      };
    }
  }
}
