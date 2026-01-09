import { SendVatInvoicesPayload } from "src/application/accouting/ports/payloads";
import { MisaInvoice, MisaInvoiceDetail } from "../dtos/send-vat-invoice.dto";


export class SendVatInvoicesToMisaMapper {
	/**
	 * Map payload chuẩn hóa → payload MISA
	 * Dùng khi gửi nhiều hóa đơn cùng lúc
	 */
	static map(payload: SendVatInvoicesPayload): MisaInvoice[] {
		const { orders, config } = payload;

		const now = new Date().toISOString();
		const companyId = Number(config.companyId);
		const userId = config.userId;
		const organizationUnitID = config.organizationUnitID;

		if (!companyId || !userId || !organizationUnitID) return []

		const invoices: (MisaInvoice | null)[] = orders.map((invoice) => {

			const details: MisaInvoiceDetail[] = invoice.items.map((item) => {
				const amountOC = item.quantity * item.price;
				const vatAmountOC = (amountOC * item.taxPercent) / 100;

				return {
					RefDetailID: item.id,
					RefID: invoice.orderId,
					InventoryItemType: item.type,
					InventoryItemCode: item.code,
					Description: item.name,
					UnitName: item.unit, // hoặc lấy từ product nếu có
					Quantity: item.quantity,
					UnitPrice: item.price,
					AmountOC: amountOC,
					Amount: amountOC, // ExchangeRate = 1
					DiscountRate: 0,
					DiscountAmountOC: 0,
					DiscountAmount: 0,
					VATRate: item.taxPercent,
					VATAmountOC: vatAmountOC, // Nguyên giá thuế
					VATAmount: vatAmountOC, // Thuế theo tỉ lệ chuyển đổi
					SortOrder: item.sortOrder,
					SortOrderView: item.sortOrderView,
				};
			});


			if (details.length === 0) return null;

			// ================== TÍNH TOTAL ==================
			const totalSaleAmountOC = details.reduce((s, d) => s + d.AmountOC, 0);
			const totalVATAmountOC = details.reduce((s, d) => s + d.VATAmountOC, 0);
			const totalAmountOC = totalSaleAmountOC + totalVATAmountOC;


			return {
				/* ================== KEY ================== */
				RefID: invoice.orderId,

				/* ================== COMPANY ================== */
				CompanyID: companyId,
				OrganizationUnitID: organizationUnitID,
				UserID: userId,

				/* ================== TEMPLATE ================== */
				InvoiceType: '1',
				InvTemplateNo: '1',
				InvoiceTemplateID: '6949f7c8-1dc9-4908-b4dd-5dbdafe14c39',
				IsInheritFromOldTemplate: false,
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
				TotalDiscountAmountOC: 0,
				TotalDiscountAmount: 0,
				// TotalAmountOC = TotalSaleAmountOC – TotalDiscountAmountOC + TotalVATAmountOC
				TotalAmountOC: totalAmountOC,
				TotalAmount: totalAmountOC,
				ContactName: invoice.customerName,
				PaymentMethod: invoice.paymentMethod,
				IsTaxReduction43: false,
				Details: details
			}
		});


		return invoices.filter(i => !!i);
	}
}
