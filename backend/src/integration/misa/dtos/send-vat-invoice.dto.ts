export enum InventoryItemType {
	Product = 1,
	Promotion = 2,
	Description = 3,
	Discount = 4,
}

export enum TypeDiscount {
	None = 0,
	ByItem = 1,
	ByInvoice = 2,
}

export enum ExchangeRateOperation {
	Multiply = 0,
	Divide = 1,
}

export enum PaymentStatus {
	Unpaid = 0,
}

export enum EInvoiceStatus {
	Default = 0,
}

export interface MisaInvoice {
	/** Khóa chính của hóa đơn */
	RefID: string;

	/** ID của công ty (lấy từ API get token) */
	CompanyID: number;

	/** ID định danh đơn vị (lấy từ API get token) */
	OrganizationUnitID: string;

	/** ID user lập hóa đơn (lấy từ API get token) */
	UserID: string;

	/** Loại hóa đơn (lấy theo kết quả API get template) */
	InvoiceType: string;

	/** Mẫu số hóa đơn (lấy theo kết quả API get template) */
	InvTemplateNo: string;

	/** ID mẫu hóa đơn (lấy theo kết quả API get template) */
	InvoiceTemplateID: string;

	/** Kiểu mẫu hóa đơn (lấy theo kết quả API get template) */
	IsInheritFromOldTemplate: boolean;

	/** Ngày hóa đơn (Datetime – ISO string) */
	InvDate: string;

	/** Số hóa đơn (mặc định truyền "Chưa cấp số") */
	InvNo: string;

	/** Nguồn tạo hóa đơn – giá trị mặc định: 0 */
	SourceType: number;

	/** Trạng thái gửi hóa đơn – giá trị mặc định: 0 */
	SendInvoiceStatus: number;

	/** Số lần gửi – giá trị mặc định: 0 */
	SendNumber: number;

	/** Mã tiền tệ (VD: VND, USD) */
	CurrencyCode: string;

	/** ID tiền tệ (VD: VND, USD) */
	CurrencyID: string;

	/** Tỷ giá (VND thì = 1) */
	ExchangeRate: number;

	/** Phép tính tỷ giá – mặc định: 0 (nhân) */
	ExchangeRateOperation: ExchangeRateOperation;

	/** Loại chiết khấu: 0-Không, 1-Theo dòng, 2-Theo hóa đơn */
	TypeDiscount: TypeDiscount;

	/** Phần trăm chiết khấu */
	DiscountRate: number;

	/** Đánh dấu hóa đơn nhiều thuế suất (true) hay 1 thuế suất (false) */
	IsMoreVATRate: boolean;

	/** Thuế suất VAT (0,5,8,10,KCT,...) */
	VATRate: number;

	/** Trạng thái hóa đơn điện tử – mặc định: 0 */
	EInvoiceStatus: number;

	/** Trạng thái thanh toán – mặc định: 0 */
	PaymentStatus: number;

	/** Quy tắc thanh toán – mặc định: 0 */
	PaymentRule: number;

	/** Bước phê duyệt – mặc định: -3 */
	ApproveStep: number;

	/** Ngày tạo hóa đơn – mặc định: DateTime.Now() */
	CreatedDate: string;

	/** Ngày chỉnh sửa hóa đơn – mặc định: DateTime.Now() */
	ModifiedDate: string;

	/** Phiên bản chỉnh sửa – mặc định: 0 */
	EditVersion: number;

	/** Loại hóa đơn gốc – mặc định: 1 */
	OrgInvoiceType: number;

	/** Tổng tiền hàng nguyên tệ */
	TotalSaleAmountOC: number;

	/** Tổng tiền hàng quy đổi = TotalSaleAmountOC * ExchangeRate */
	TotalSaleAmount: number;

	/** Tổng tiền VAT nguyên tệ */
	TotalVATAmountOC: number;

	/** Tổng tiền VAT quy đổi = TotalVATAmountOC * ExchangeRate */
	TotalVATAmount: number;

	/** Tổng tiền chiết khấu nguyên tệ */
	TotalDiscountAmountOC: number;

	/** Tổng tiền chiết khấu quy đổi */
	TotalDiscountAmount: number;

	/** Tổng tiền thanh toán nguyên tệ */
	TotalAmountOC: number;

	/** Tổng tiền thanh toán quy đổi */
	TotalAmount: number;

	/** Mã số thuế khách hàng */
	AccountObjectTaxCode?: string;

	/** Tên đơn vị khách hàng */
	AccountObjectName?: string;

	/** Mã khách hàng */
	AccountObjectCode?: string;

	/** Người mua hàng */
	ContactName?: string;

	/** Email người nhận hóa đơn */
	ReceiverEmail?: string;

	/** Tên người nhận hóa đơn */
	ReceiverName?: string;

	/** Số điện thoại người mua hàng */
	ReceiverMobile?: string;

	/** Hình thức thanh toán (TM, CK, TM/CK,...) */
	PaymentMethod: string;

	/** Đánh dấu nếu hóa đơn có thuế suất 8% (true/false) */
	IsTaxReduction43: boolean;

	/** Danh sách chi tiết hàng hóa */
	InvoiceDetails: MisaInvoiceDetail[];

	/** Mã đơn hàng */
	TransportContractCode?: string;

	/** Dữ liệu tùy chỉnh */
	CustomData?: string;
	
	[key: string]: any; // any type for custom data
}


export interface MisaInvoiceDetail {
	/** ID của dòng hàng hóa */
	RefDetailID: string;

	/** ID của hóa đơn (mapping với master RefID) */
	RefID: string;

	/**
	 * Loại hàng hóa
	 * 1: Product
	 * 2: Promotion
	 * 3: Description
	 * 4: Discount
	 */
	InventoryItemType: InventoryItemType;

	/** Mã hàng hóa */
	InventoryItemCode: string;

	/** Tên / mô tả hàng hóa */
	Description: string;

	/** Đơn vị tính */
	UnitName: string;

	/** Số lượng */
	Quantity: number;

	/** Đơn giá */
	UnitPrice: number;

	/** Thành tiền nguyên tệ = Quantity * UnitPrice */
	AmountOC: number;

	/** Thành tiền quy đổi = AmountOC * ExchangeRate */
	Amount: number;

	/** Phần trăm chiết khấu */
	DiscountRate: number;

	/** Tiền chiết khấu nguyên tệ */
	DiscountAmountOC: number;

	/** Tiền chiết khấu quy đổi */
	DiscountAmount: number;

	/** Thuế suất VAT */
	VATRate: number;

	/** Tiền VAT nguyên tệ = AmountOC * VATRate / 100 */
	VATAmountOC: number;

	/** Tiền VAT quy đổi = VATAmountOC * ExchangeRate */
	VATAmount: number;

	/** Thứ tự dòng */
	SortOrder: number;

	/**
	 * Thứ tự hiển thị
	 * - InventoryItemType = 3,4 → null
	 */
	SortOrderView?: number;
}
