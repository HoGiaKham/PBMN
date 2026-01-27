import { SendVatInvoicesPayload } from "src/application/accouting/ports/payloads";
import { InventoryItemType, MisaInvoice, MisaInvoiceDetail } from "../dtos/send-vat-invoice.dto";


export class SendVatInvoicesToMisaMapper {
	static roundDiscountRate(value: number) {
		if (!value || !isFinite(value)) return 0;

		// Làm tròn 4 chữ số thập phân
		let rounded = Math.round(value * 10000) / 10000;

		// Giới hạn tối đa 2 chữ số phần nguyên (99.9999)
		if (rounded > 99.9999) rounded = 99.9999;

		return rounded;
	};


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
				if (item.type === 2) {
					// Hàng tặng
					return {
						RefDetailID: item.id,
						RefID: invoice.orderId,
						InventoryItemType: InventoryItemType.Promotion,
						InventoryItemCode: item.code,
						Description: item.name,
						UnitName: item.unit,
						Quantity: item.quantity,
						UnitPrice: 0,
						IsPromotion: true,
						IsTemp: false,

						AmountOC: 0, // Thành tiền trước thuế
						Amount: 0, // ExchangeRate = 1

						DiscountRate: 0,
						DiscountAmountOC: 0,
						DiscountAmount: 0,

						VATRate: item.taxPercent,
						VATAmountOC: 0, // Nguyên giá thuế
						VATAmount: 0, // Thuế theo tỉ lệ chuyển đổi

						SortOrder: item.sortOrder,
						SortOrderView: item.sortOrderView,
					};
				}

				const vatRate = item.taxPercent / 100;
				const discount = item.discount || 0;
				const totalBeforeDiscount = item.totalAmount + discount;
				// Tính tiền hàng trước thuế
				const amountOC = totalBeforeDiscount / (1 + vatRate);
				// Tính đơn giá trước thuế
				const unitPriceOC = amountOC / item.quantity;
				// Tính tiền chiết khấu
				const discountAmountOC = discount / (1 + vatRate);
				// Tính tỷ lệ chiết khấu (%)
				const discountRate = SendVatInvoicesToMisaMapper.roundDiscountRate(discount / totalBeforeDiscount * 100);
				// Thành tiền
				// const amount = amountOC - discountAmountOC;
				// Tính tiền VAT
				const vatAmountOC = (amountOC - discountAmountOC) * vatRate;

				return {
					RefDetailID: item.id,
					RefID: invoice.orderId,
					InventoryItemType: InventoryItemType.Product,
					InventoryItemCode: item.code,
					Description: item.name,
					UnitName: item.unit,
					Quantity: item.quantity,
					UnitPrice: unitPriceOC || 0,
					IsPromotion: false,
					IsTemp: false,

					AmountOC: amountOC || 0, // Thành tiền trước thuế
					Amount: amountOC || 0, // ExchangeRate = 1

					DiscountRate: discountRate,
					DiscountAmountOC: discountAmountOC,
					DiscountAmount: discountAmountOC,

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
			const totalDiscountAmountOC = details.reduce((s, d) => s + d.DiscountAmountOC, 0);
			const totalAmountOC = totalSaleAmountOC - totalDiscountAmountOC + totalVATAmountOC;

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
				TypeDiscount: 1,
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
				// Tổng tiền hàng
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
				// ContractCode: invoice.trackingNumber,
				// BuyerDeliveryOrderNumber: invoice.trackingNumber,

				// Dữ liệu tùy chỉnh
				CustomData: JSON.stringify({
					TrackingNumber: invoice.trackingNumber,
					// TransportContractCode: invoice.trackingNumber,
					// ContractCode: invoice.trackingNumber,
				}),
			}
		});


		return invoices.filter(i => !!i);
	}
}
