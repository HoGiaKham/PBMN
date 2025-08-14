export enum ColumnFormat {
	TEXT = 'text',
	NUMBER = 'number',
	MONEY = 'money',
	PERCENT = 'percent',
	DATE = 'date',
	ENUM = 'enum',
}

export enum DataSource {
	CAMPAIGN = 'campaign',
	INSIGHTS = 'insights',
}

// Các key cột mặc định sẽ luôn fetch từ API FB
export const DEFAULT_FETCH_COLUMNS = ['name', 'id'];

// Các key cột mặc định sẽ luôn visible
export const DEFAULT_VISIBLE_COLUMNS = ['name'];

export enum ColumnGroupCode {
	PERFORMANCE = 'performance',                   // Hiệu quả
	COST = 'cost',                                 // Chi phí
	FUNNEL = 'funnel',                             // Phễu hiệu quả
	PAGE_POSTS = 'page_posts',                     // Bài viết trên trang
	MESSAGING = 'messaging',                       // Nhắn tin
	CALLS = 'calls',                               // Gọi điện
	MEDIA_FILES = 'media_files',                   // File phương tiện
	CLICKS = 'clicks',                             // Số lượt click
	AWARENESS = 'awareness',                       // Mức độ nhận biết
	CONVERSIONS = 'conversions',                   // Lượt chuyển đổi
	AUDIENCE_IDS = 'audience_ids',                 // Tên & ID đối tượng
	STATUS_DATES = 'status_dates',                 // Trạng thái & ngày
	BUDGET_OBJECTIVE_SCHEDULE = 'budget_objective_schedule', // Mục tiêu ngân sách & lịch chạy
	TARGETING = 'targeting',                       // Nhắm mục tiêu
	CREATIVE = 'creative',                         // Nội dung quảng cáo
	TRACKING_SOURCE = 'tracking_source',           // Nguồn theo dõi
	OPTIMIZATION = 'optimization',                 // Tối ưu hóa
}