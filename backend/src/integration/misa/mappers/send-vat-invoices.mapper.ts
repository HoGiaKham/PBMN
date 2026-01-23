import { SendVatInvoicesPayload } from "src/application/accouting/ports/payloads";
import { MisaInvoice, MisaInvoiceDetail } from "../dtos/send-vat-invoice.dto";


export class SendVatInvoicesToMisaMapper {
	/**
	 * Map payload chuẩn hóa → payload MISA
	 * Dùng khi gửi nhiều hóa đơn cùng lúc
	 */
	static map(payload: SendVatInvoicesPayload): MisaInvoice[] {
		const { orders, config, templateId, templateType, templateCode } = payload;

		const now = new Date().toISOString();
		const companyId = Number(config.companyId);
		const userId = config.userId;
		const organizationUnitID = config.organizationUnitID;

		if (!companyId || !userId || !organizationUnitID) return []

		const invoices: (MisaInvoice | null)[] = orders.map((invoice) => {

			const details: MisaInvoiceDetail[] = invoice.items.map((item) => {
				// Tính tiền hàng trước thuế
				const amountOC = item.type === 2 ? 0 : item.totalAmount / (1 + (item.taxPercent / 100));
				const unitPriceOC = item.type === 2 ? 0 : amountOC / item.quantity;
				const vatAmountOC = item.type === 2 ? 0 : (unitPriceOC * item.quantity * item.taxPercent) / 100;

				return {
					RefDetailID: item.id,
					RefID: invoice.orderId,
					InventoryItemType: item.type,
					InventoryItemCode: item.code,
					Description: item.name,
					UnitName: item.unit, // hoặc lấy từ product nếu có
					Quantity: item.quantity,
					UnitPrice: unitPriceOC || 0,

					AmountOC: amountOC || 0, // Thành tiền trước thuế
					Amount: amountOC || 0, // ExchangeRate = 1

					DiscountRate: 0,
					DiscountAmountOC: 0,
					DiscountAmount: 0,

					VATRate: item.taxPercent,
					VATAmountOC: vatAmountOC || 0, // Nguyên giá thuế
					VATAmount: vatAmountOC || 0, // Thuế theo tỉ lệ chuyển đổi

					SortOrder: item.sortOrder,
					SortOrderView: item.sortOrderView,
				};
			});


			if (details.length === 0) return null;

			// ================== TÍNH TOTAL ==================
			const totalSaleAmountOC = details.reduce((s, d) => s + d.AmountOC, 0);
			const totalVATAmountOC = details.reduce((s, d) => s + d.VATAmountOC, 0);
			const totalDiscountAmountOC = invoice.discountAmount;
			const totalAmountOC = totalSaleAmountOC + totalVATAmountOC - totalDiscountAmountOC;


			return {
				/* ================== KEY ================== */
				RefID: invoice.orderId,

				/* ================== COMPANY ================== */
				CompanyID: companyId,
				OrganizationUnitID: organizationUnitID,
				UserID: userId,

				/* ================== TEMPLATE ================== */
				InvoiceType: templateType,
				InvTemplateNo: templateCode,
				InvoiceTemplateID: templateId,
				IsInheritFromOldTemplate: false,

				/* ================== INVOICE ================== */
				InvDate: now,
				InvNo: '<Chưa cấp số>',
				SourceType: 0,
				SendInvoiceStatus: 0,
				SendNumber: 0,
				CurrencyCode: 'VND',
				CurrencyID: 'VND',
				ExchangeRate: 1,
				TypeDiscount: 0,
				DiscountRate: 0,
				IsMoreVATRate: false,
				VATRate: 0,
				ExchangeRateOperation: 0,
				EInvoiceStatus: 0,
				PaymentStatus: 0,
				PaymentRule: 0,
				ApproveStep: -3,
				CreatedDate: now,
				ModifiedDate: now,
				EditVersion: 0,
				OrgInvoiceType: 1,
				TotalSaleAmountOC: totalSaleAmountOC,
				TotalSaleAmount: totalSaleAmountOC,
				TotalVATAmountOC: totalVATAmountOC,
				TotalVATAmount: totalVATAmountOC,
				TotalDiscountAmountOC: totalDiscountAmountOC,
				TotalDiscountAmount: totalDiscountAmountOC,
				// TotalAmountOC = TotalSaleAmountOC – TotalDiscountAmountOC + TotalVATAmountOC
				TotalAmountOC: totalAmountOC,
				TotalAmount: totalAmountOC,
				ContactName: invoice.customerName,
				ReceiverMobile: invoice.customerPhone,
				PaymentMethod: invoice.paymentMethod,
				IsTaxReduction43: false,
				InvoiceDetails: details,
				TransportContractCode: invoice.trackingNumber,
				ContractCode: invoice.trackingNumber,
				BuyerDeliveryOrderNumber: invoice.trackingNumber,

				// Dữ liệu tùy chỉnh
				CustomData: JSON.stringify({
					TrackingNumber: invoice.trackingNumber,
					TransportContractCode: invoice.trackingNumber,
					ContractCode: invoice.trackingNumber,
				}),
			}
		});


		return invoices.filter(i => !!i);
	}
}
