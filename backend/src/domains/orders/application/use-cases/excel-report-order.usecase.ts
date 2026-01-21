import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as XLSX from 'xlsx';
import { OrderEntity } from "../../domain/entities/order.entity";

@Injectable()
export class ExcelReportOrderUseCase {
	private INVOICE_EXCEL_HEADERS = [
		'Số thứ tự hóa đơn (*)',
		'Ngày hóa đơn',
		'Tên đơn vị mua hàng',
		'Mã khách hàng',
		'Địa chỉ',
		'Mã số thuế',
		'Người mua hàng',
		'Email',
		'Hình thức thanh toán',
		'Loại tiền',
		'Tỷ giá',
		'Tỷ lệ CK(%)',
		'Tiền CK',
		'Mã đơn vận',
		'Số điện thoại',
		'Tên hàng hóa/dịch vụ (*)',
		'Mã hàng',
		'ĐVT',
		'Số lượng',
		'Đơn giá',
		'Tỷ lệ CK (%)',
		'Tiền CK',
		'% thuế GTGT',
		'Tiền thuế GTGT',
		'Thành tiền(*)',
	];

	constructor(
		@InjectRepository(OrderEntity)
		private readonly orderRepository: Repository<OrderEntity>,
	) { }

	async execute(fileBuffer: Buffer): Promise<Buffer> {
		// 1. Đọc workbook
		const workbook = XLSX.read(fileBuffer, { type: 'buffer' });

		// 2. Lấy sheet đầu tiên
		const sheetName = workbook.SheetNames[0];
		const sheet = workbook.Sheets[sheetName];

		// 3. Convert sheet → JSON (mỗi dòng là 1 object)
		const rows = XLSX.utils.sheet_to_json(sheet, {
			header: 1,
			defval: null, // ô trống = null
		});

		// 4. Log từng dòng (debug)
		const trackingDateMap = new Map<string, string>();

		rows.forEach((row: any, index) => {
			let tracking: string = row[0]?.toString().trim();
			if (tracking.includes('.')) {
				const splits = tracking.split('.')
				tracking = splits[splits.length - 1]
			}

			const invoiceDate = row[1];

			if (!tracking) {
				console.warn(`Row ${index + 1} thiếu tracking_number`);
				return;
			}

			// normalize ngày (tránh Date object)
			let normalizedDate = '';
			if (invoiceDate instanceof Date) {
				normalizedDate = invoiceDate.toISOString().slice(0, 10);
			} else if (invoiceDate) {
				normalizedDate = invoiceDate.toString();
			}

			trackingDateMap.set(tracking, normalizedDate);
		});
		const trackingNumbers = Array.from(trackingDateMap.keys());

		const rawRows = await this.orderRepository
			.createQueryBuilder('order')

			// shipment hiện tại
			.innerJoin('order.currentShipment', 'shipment')

			// order items
			.leftJoin('order.items', 'item')

			// variant (có relation)
			.leftJoin('item.variant', 'variant')

			// product (KHÔNG có relation → JOIN THỦ CÔNG)
			.leftJoin(
				'product',
				'product',
				'product.id::varchar = item.product_id::varchar'
			)

			// SELECT RÕ RÀNG
			.select([
				// order
				'order.id AS order_id',
				'order.orderNumber AS order_number',
				'order.customerPhone AS customer_phone',

				// shipment
				'shipment.trackingNumber AS tracking_number',
				'shipment.customer AS customer',

				// item
				'item.id AS item_id',
				'item.price AS item_price',
				'item.is_gift AS item_is_gift',
				'item.total AS item_total',
				'item.quantity AS item_quantity',

				'product.code AS product_code', // Mã sản phẩm
				'product.taxName AS product_tax_name', // Tên theo thuế
				'product.taxPercent AS product_tax_percent', // Tên theo thuế
				'product.unit AS product_unit', // Đơn vị tính
				'product.weight AS product_weight', // Đơn vị tính

				// variant
				'variant.code AS variant_code',
				'variant.taxName AS variant_tax_name',
				'variant.unit AS variant_unit', // Đơn vị tính
				'variant.taxPercent AS variant_tax_percent',
				'variant.weight AS variant_weight',
			])

			.where('shipment.trackingNumber IN (:...trackingNumbers)', {
				trackingNumbers,
			})

			.getRawMany();


		const outputRows: Record<string, any>[] = [];
		const orders = this.groupByOrder(rawRows)
		const foundTrackingSet = new Set<string>();

		rawRows.forEach((r: any) => {
			if (r.tracking_number) {
				foundTrackingSet.add(r.tracking_number);
			}
		});

		Array.from(orders.values()).forEach((order: any, orderIndex) => {
			order.items.forEach((item: any, itemIndex: number) => {
				const row = this.createEmptyInvoiceRow();
				if (itemIndex === 0) {
					const invoiceDate = trackingDateMap.get(order.trackingNumber);
					row['Số thứ tự hóa đơn (*)'] = orderIndex + 1;
					row['Ngày hóa đơn'] = invoiceDate ?? '';
					row['Địa chỉ'] = order.customer?.address ?? '';
					row['Người mua hàng'] = order.customer?.name ?? '';
					row['Mã đơn vận'] = order.trackingNumber ?? '';
					row['Số điện thoại'] = order.customer?.phone ?? '';
				}

				row['Tên hàng hóa/dịch vụ (*)'] = `${item.taxName}${item.isGift ? ' (Hàng tặng khuyến mãi không thu tiền)' : ''}`;
				row['Mã hàng'] = item.productCode;
				row['ĐVT'] = item.unit;

				// số lượng dựa trên kg 1 order item nhiều sp thì nhân lên
				const soluong = (item.weight / 1000) * item.quantity;
				// đơn giá trước thuế
				const dongiatruocthue = item.total / (1 + (item.taxPercent / 100)) / soluong
				// thuế giá trị gia tăng
				const thue = dongiatruocthue * (item.taxPercent / 100)

				row['Số lượng'] = item.weight ? soluong : '...';
				row['Đơn giá'] = item.isGift ? 0 : (dongiatruocthue || '...');
				row['% thuế GTGT'] = item.taxPercent;
				row['Tiền thuế GTGT'] = item.isGift ? '...' : thue || '...';
				row['Thành tiền(*)'] = item.isGift ? 0 : item.total;

				outputRows.push(row);
			});
		})

		const outSheet = XLSX.utils.json_to_sheet(outputRows, {
			header: this.INVOICE_EXCEL_HEADERS,
			skipHeader: false,
		});

		outSheet['!cols'] = [
			{ wch: 10 }, // Số thứ tự hóa đơn
			{ wch: 18 }, // Ngày hóa đơn
			{ wch: 5 }, // Tên đơn vị mua hàng
			{ wch: 5 }, // Mã KH
			{ wch: 40 }, // Địa chỉ
			{ wch: 15 }, // MST
			{ wch: 20 }, // Người mua
			{ wch: 5 }, // Email
			{ wch: 5 }, // Hình thức thanh toán
			{ wch: 5 }, // Loại tiền
			{ wch: 5 }, // Tỷ giá
			{ wch: 5 }, // Tỷ lệ CK
			{ wch: 5 }, // Tiền CK
			{ wch: 25 }, // Mã đơn vận
			{ wch: 15 }, // SĐT
			{ wch: 40 }, // Tên hàng hóa
			{ wch: 15 }, // Mã hàng
			{ wch: 10 }, // ĐVT
			{ wch: 10 }, // Số lượng
			{ wch: 15 }, // Đơn giá
			{ wch: 12 }, // Tỷ lệ CK
			{ wch: 15 }, // Tiền CK
			{ wch: 12 }, // % VAT
			{ wch: 18 }, // Tiền VAT
			{ wch: 18 }, // Thành tiền
		];

		const outWorkbook = XLSX.utils.book_new();
		XLSX.utils.book_append_sheet(outWorkbook, outSheet, 'Invoices');

		this.enableWrapText(outSheet);

		return XLSX.write(outWorkbook, {
			type: 'buffer',
			bookType: 'xlsx',
			cellStyles: true,
		});
	}

	createEmptyInvoiceRow(): Record<string, any> {
		const row: Record<string, any> = {};

		for (const header of this.INVOICE_EXCEL_HEADERS) {
			row[header] = '';
		}

		return row;
	}

	groupByOrder(rawRows: any) {
		const orderMap = new Map<string, any>();

		for (const r of rawRows) {
			if (!orderMap.has(r.order_id)) {
				orderMap.set(r.order_id, {
					orderId: r.order_id,
					orderNumber: r.order_number,
					trackingNumber: r.tracking_number,
					customer: r.customer ?? null,
					items: [],
				});
			}

			const order = orderMap.get(r.order_id)!;

			order.items.push({
				quantity: this.toNumber(r.item_quantity),
				price: this.toNumber(r.item_pric),
				total: this.toNumber(r.item_total),
				isGift: r.item_is_gift,

				// ưu tiên dữ liệu theo snapshot
				taxName:
					r.variant_tax_name
					?? r.product_tax_name
					?? '',

				productCode:
					r.variant_code
					?? r.product_code
					?? '',

				unit:
					r.variant_unit
					?? r.product_unit
					?? '',

				taxPercent: this.toNumber(
					r.variant_tax_percent
					?? r.product_tax_percent
					?? 0),

				weight: this.toNumber(
					r.variant_weight
					?? r.product_weight
					?? 0),
			});
		}

		return orderMap;
	}

	enableWrapText(sheet: XLSX.WorkSheet) {
		if (!sheet['!ref']) return;

		const range = XLSX.utils.decode_range(sheet['!ref']);

		for (let R = range.s.r; R <= range.e.r; R++) {
			for (let C = range.s.c; C <= range.e.c; C++) {
				const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
				const cell = sheet[cellAddress];

				if (!cell) continue;

				cell.s = {
					...(cell.s || {}),
					alignment: {
						...(cell.s?.alignment || {}),
						wrapText: true,
						vertical: 'top',
					},
				};
			}
		}
	}

	toNumber(value: any): number {
		if (value === null || value === undefined) return 0;
		if (typeof value === 'number') return value;
		const n = Number(value);
		return Number.isNaN(n) ? 0 : n;
	}
}
