import { Injectable } from "@nestjs/common";
import { GetReceiptPayload } from "src/application/accouting/ports/payloads";
import { GetReceiptResult } from "src/application/accouting/ports/results";
import { ErrorCodes } from "src/common/exceptions/error-codes";
import { MISA_API_ENDPOINTS } from "../constants/misa-api.constants";
import { MisaClient } from "../misa.client";

@Injectable()
export class GetReceiptUseCase {
  constructor(private client: MisaClient) { }

  async execute(input: GetReceiptPayload): Promise<GetReceiptResult> {
    try {
      const config = input.config;

      // Xây dựng body request
      const body: any = {
        TaxCode: config.taxCode,
      };

      // Thêm RefID nếu có invoiceId
      if (input.invoiceId) {
        body.RefID = input.invoiceId;
      }

      // Thêm OrderID nếu có orderId (nếu API hỗ trợ)
      if (input.orderId) {
        body.OrderID = input.orderId;
      }

      const response = await this.client.post({
        url: MISA_API_ENDPOINTS.GET_RECEIPT,
        body: body,
        header: {
          taxcode: config.taxCode,
          Authorization: `Bearer ${config.accessToken}`,
        },
      });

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

        // Kiểm tra nếu có lỗi từ API
        if (rawData.ErrorMessage || rawData.Error) {
          return {
            success: false,
            message: rawData.ErrorMessage || rawData.Error || 'Lỗi khi lấy thông tin hóa đơn',
            errorCode: rawData.ErrorCode || ErrorCodes.OPERATION_FAILED,
          };
        }

        // Kiểm tra nếu không tìm thấy hóa đơn
        if (!rawData.RefID && !rawData.InvNo) {
          return {
            success: false,
            message: 'Không tìm thấy hóa đơn',
            errorCode: ErrorCodes.RESOURCE_NOT_FOUND,
          };
        }

        // Map dữ liệu từ MISA response sang format chuẩn
        const invoice = {
          invoiceId: rawData.RefID || input.invoiceId || '',
          invoiceNumber: rawData.InvNo || '',
          invoiceSeries: rawData.InvSeries,
          issueDate: rawData.InvDate ? new Date(rawData.InvDate) : undefined,
          lookupCode: rawData.LookupCode,
          status: rawData.Status || rawData.SendInvoiceStatus?.toString(),
          totalSaleAmount: rawData.TotalSaleAmount || rawData.TotalSaleAmountOC,
          totalVATAmount: rawData.TotalVATAmount || rawData.TotalVATAmountOC,
          totalAmount: rawData.TotalAmount || rawData.TotalAmountOC,
          customer: {
            name: rawData.AccountObjectName || rawData.ContactName,
            taxCode: rawData.AccountObjectTaxCode,
            address: rawData.AccountObjectAddress,
            email: rawData.ReceiverEmail,
            phone: rawData.ReceiverMobile,
          },
          items: rawData.InvoiceDetails?.map((detail: any) => ({
            code: detail.InventoryItemCode,
            name: detail.Description,
            quantity: detail.Quantity,
            unit: detail.UnitName,
            price: detail.UnitPrice || detail.AmountOC / (detail.Quantity || 1),
            totalAmount: detail.AmountOC || detail.Amount,
            taxPercent: detail.VATRate,
            taxAmount: detail.VATAmountOC || detail.VATAmount,
          })) || [],
          rawData: rawData,
        };

        return {
          success: true,
          message: 'Lấy thông tin hóa đơn thành công',
          invoice: invoice,
        };
      }

      return {
        success: false,
        message: 'Không nhận được phản hồi từ MISA API',
        errorCode: ErrorCodes.OPERATION_FAILED,
      };
    } catch (error: any) {
      // Xử lý lỗi và return format chuẩn
      const errorMessage = error?.message || error?.response?.data?.message || 'Lỗi khi gọi MISA API';
      const errorCode = error?.response?.data?.errorCode || ErrorCodes.OPERATION_FAILED;
      
      return {
        success: false,
        message: errorMessage,
        errorCode: errorCode,
      };
    }
  }
}
