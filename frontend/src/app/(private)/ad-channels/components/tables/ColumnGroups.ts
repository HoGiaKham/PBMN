
// // ====== Types bạn đã có từ campaign-columns.ts ======
// export type ColumnFormat = 'text' | 'number' | 'money' | 'percent' | 'date' | 'enum';
// export type ColumnSource = 'campaign' | 'insights' | 'computed';

// export enum ColumnSubGroup {
// 	Main = 'main',          // Hiệu quả chính
// 	Cost = 'cost',          // Chi phí/Đơn giá
// 	Funnel = 'funnel',      // Phễu hiệu quả
// }

// export const SUBGROUP_LABELS: Record<ColumnSubGroup, string> = {
// 	[ColumnSubGroup.Main]: 'Hiệu quả chính',
// 	[ColumnSubGroup.Cost]: 'Chi phí/Đơn giá',
// 	[ColumnSubGroup.Funnel]: 'Phễu hiệu quả',
// };

// export enum ColumnGroup {
// 	Core = 'core',
// 	Performance = 'performance',
// 	Cost = 'cost',
// 	Budget = 'budget',
// 	Timing = 'timing',
// 	Meta = 'meta',
// 	Special = 'special',
// }

// export interface ColumnItem {
// 	id: number;
// 	key: string;
// 	label: string;
// 	group: ColumnGroup;
// 	format: ColumnFormat;
// 	source: ColumnSource;
// 	width?: number;
// 	defaultVisible?: boolean;
// 	description?: string;
// }

// // Tên nhóm
// export const GROUP_LABELS: Record<ColumnGroup, string> = {
// 	[ColumnGroup.Core]: 'Cốt lõi',
// 	[ColumnGroup.Performance]: 'Hiệu quả',
// 	[ColumnGroup.Cost]: 'Chi phí/Đơn giá',
// 	[ColumnGroup.Budget]: 'Ngân sách',
// 	[ColumnGroup.Timing]: 'Thời gian',
// 	[ColumnGroup.Meta]: 'Thiết lập',
// 	[ColumnGroup.Special]: 'Danh mục đặc biệt',
// };

// // Thứ tự render nhóm (core để đầu)
// export const GROUP_ORDER: ColumnGroup[] = [
// 	ColumnGroup.Core,
// 	ColumnGroup.Performance,
// 	ColumnGroup.Cost,
// 	ColumnGroup.Budget,
// 	ColumnGroup.Timing,
// 	ColumnGroup.Meta,
// 	ColumnGroup.Special,
// ];

// // Cột core khoá (không cho ẩn)
// export const CORE_LOCKED_KEYS = ['campaign', 'status'] as const;

// // ====== Helper nhỏ: group on-the-fly ======
// export function groupColumns(cols: ColumnItem[]) {
// 	const map = new Map<ColumnGroup, { name: ColumnGroup; label: string; columns: ColumnItem[] }>();
// 	for (const g of GROUP_ORDER) {
// 		map.set(g, { name: g, label: GROUP_LABELS[g], columns: [] });
// 	}
// 	for (const c of cols) {
// 		if (!map.has(c.group)) {
// 			map.set(c.group, { name: c.group, label: GROUP_LABELS[c.group] ?? String(c.group), columns: [] });
// 		}
// 		map.get(c.group)!.columns.push(c);
// 	}
// 	return GROUP_ORDER
// 		.map((g) => map.get(g)!)
// 		.filter(Boolean);
// }

// export const RAW_COLUMNS: Omit<ColumnItem, 'id'>[] = [
// 	// ===== Core (hiển thị chính) =====
// 	{ key: 'id', label: 'Campaign ID', group: ColumnGroup.Core, format: 'text', source: 'campaign', width: 220 },
// 	{ key: 'name', label: 'Campaign Name', group: ColumnGroup.Core, format: 'text', source: 'campaign', width: 320, defaultVisible: true },
// 	{ key: 'status', label: 'Status', group: ColumnGroup.Core, format: 'enum', source: 'campaign', width: 120, defaultVisible: true },
// 	{ key: 'effective_status', label: 'Effective', group: ColumnGroup.Core, format: 'enum', source: 'campaign', width: 120 },

// 	// ===== Hiệu quả (Performance) =====
// 	{ key: 'tracking_setup', label: 'Cài đặt ghi nhận', group: ColumnGroup.Performance, format: 'text', source: 'insights', width: 160 },
// 	{ key: 'actions', label: 'Hành động', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 130 },
// 	{ key: 'results', label: 'Kết quả', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 130 },
// 	{ key: 'impressions', label: 'Lượt hiển thị', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 140 },
// 	{ key: 'reach', label: 'Người tiếp cận', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 120 },
// 	{ key: 'delivery', label: 'Phân phối', group: ColumnGroup.Performance, format: 'enum', source: 'insights', width: 120 },
// 	{ key: 'clicks_all', label: 'Số lần nhấp (Tất cả)', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 150 },


// 	// // ===== Meta (thuộc tính/thiết lập) =====
// 	// { key: 'objective', label: 'Objective', group: ColumnGroup.Meta, format: 'enum', source: 'campaign', width: 160 },
// 	// { key: 'buying_type', label: 'Buying Type', group: ColumnGroup.Meta, format: 'enum', source: 'campaign', width: 140 },
// 	// { key: 'bid_strategy', label: 'Bid Strategy', group: ColumnGroup.Meta, format: 'enum', source: 'campaign', width: 180 },
// 	// { key: 'account_id', label: 'Account ID', group: ColumnGroup.Meta, format: 'text', source: 'campaign', width: 160 },
// 	// { key: 'source_campaign_id', label: 'Source Campaign', group: ColumnGroup.Meta, format: 'text', source: 'campaign', width: 200, description: 'ID campaign gốc (nếu được tạo từ clone/ nguồn khác)' },

// 	// // ===== Budget (ngân sách) =====
// 	// { key: 'daily_budget', label: 'Daily Budget', group: ColumnGroup.Budget, format: 'money', source: 'campaign', width: 160 },
// 	// { key: 'lifetime_budget', label: 'Lifetime Budget', group: ColumnGroup.Budget, format: 'money', source: 'campaign', width: 170 },
// 	// { key: 'budget_remaining', label: 'Budget Remaining', group: ColumnGroup.Budget, format: 'money', source: 'campaign', width: 170 },
// 	// { key: 'spend_cap', label: 'Spend Cap', group: ColumnGroup.Budget, format: 'money', source: 'campaign', width: 150 },

// 	// // ===== Timing (thời gian) =====
// 	// { key: 'start_time', label: 'Start Time', group: ColumnGroup.Timing, format: 'date', source: 'campaign', width: 170 },
// 	// { key: 'stop_time', label: 'Stop Time', group: ColumnGroup.Timing, format: 'date', source: 'campaign', width: 170 },
// 	// { key: 'created_time', label: 'Created Time', group: ColumnGroup.Timing, format: 'date', source: 'campaign', width: 170 },
// 	// { key: 'updated_time', label: 'Updated Time', group: ColumnGroup.Timing, format: 'date', source: 'campaign', width: 170, defaultVisible: true },

// 	// // ===== Special (danh mục đặc biệt) =====
// 	// { key: 'special_ad_categories', label: 'Special Ad Categories', group: ColumnGroup.Special, format: 'text', source: 'campaign', width: 220, description: 'Danh sách category (array) – hiển thị dạng CSV' },
// 	// { key: 'special_ad_category_country', label: 'Special Category Country', group: ColumnGroup.Special, format: 'text', source: 'campaign', width: 220, description: 'Danh sách quốc gia (array) – hiển thị dạng CSV' },

// 	// // ===== (Tuỳ chọn) Performance/Cost từ INSIGHTS — nếu bạn muốn gom vào chung =====
// 	// // Bạn có thể xoá block dưới nếu muốn “chỉ campaign fields”.
// 	// { key: 'impressions', label: 'Impressions', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 140 },
// 	// { key: 'reach', label: 'Reach', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 120 },
// 	// { key: 'views', label: 'Views', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 120 },
// 	// { key: 'frequency', label: 'Frequency', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 120 },
// 	// { key: 'ctr', label: 'CTR (All)', group: ColumnGroup.Performance, format: 'percent', source: 'insights', width: 120 },
// 	// { key: 'results', label: 'Results', group: ColumnGroup.Performance, format: 'number', source: 'insights', width: 130 },
// 	// { key: 'results_value', label: 'Results Value', group: ColumnGroup.Performance, format: 'money', source: 'insights', width: 150 },

// 	// { key: 'amount_spent', label: 'Amount Spent', group: ColumnGroup.Cost, format: 'money', source: 'insights', width: 150, defaultVisible: true },
// 	// { key: 'cpc_all', label: 'CPC (All)', group: ColumnGroup.Cost, format: 'money', source: 'insights', width: 130 },
// 	// { key: 'cpm', label: 'CPM', group: ColumnGroup.Cost, format: 'money', source: 'insights', width: 120 },
// 	// { key: 'cpp', label: 'CPP', group: ColumnGroup.Cost, format: 'money', source: 'insights', width: 120, description: 'Cost per result' },
// 	// { key: 'roas', label: 'ROAS', group: ColumnGroup.Cost, format: 'number', source: 'insights', width: 120 },
// ];

// /** Xuất mảng cột có id tăng dần — sẵn sàng để lưu DB hoặc dùng trực tiếp */
// export const CAMPAIGN_COLUMNS: ColumnItem[] = RAW_COLUMNS.map((c, i) => ({
// 	id: i + 1,
// 	...c,
// }));
