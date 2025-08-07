export interface FacebookAdAccount {
	id: string;                        // ID tài khoản quảng cáo (e.g. act_123456)
	name: string;                     // Tên tài khoản quảng cáo
	account_status: number;          // Mã trạng thái tài khoản (map thành text trên UI)
	currency: string;                // Loại tiền tệ (e.g. VND, USD)
	timezone_name: string;          // Múi giờ (e.g. Asia/Ho_Chi_Minh)
	amount_spent?: string;          // Tổng tiền đã chi tiêu (chữ số dạng string)

	created_time?: string;          // ISO date string
	disable_reason?: number;        // Mã lý do vô hiệu hóa (map thành text)

	spend_cap?: string;             // Giới hạn chi tiêu tổng (nếu có)

	business?: {
		id: string;
		name: string;
	};

	owner?: {
		id: string;
		name: string;
	};

	end_advertiser?: string | null;
	media_agency?: string | null;
	partner?: string | null;

	min_daily_budget?: string;      // Đơn vị micros (chia 1_000_000 để hiển thị)
}
