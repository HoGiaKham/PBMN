import { ColumnGroup, TableConfig, TableConfigColumn } from "@/features/table-config/types";

/* ===== Helper: build default columns khi cần merge cột mới ===== */
export function buildDefaultColumns(groups: ColumnGroup[]): TableConfigColumn[] {
	const gSorted = [...groups].sort(
		(a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id
	);
	let order = 0;
	const out: TableConfigColumn[] = [];

	for (const g of gSorted) {
		const cols = [...(g.columns ?? [])].sort(
			(a, b) => (a.defaultOrder ?? 0) - (b.defaultOrder ?? 0) || a.id - b.id
		);
		for (const c of cols) {
			if (c.defaultVisible) {
				out.push({
					columnId: c.id,
					selected: !!(c.defaultVisible || c.defaultFetch),
					visible: !!c.defaultVisible,
					orderIndex: order++,
				});
			}
		}
	}
	return out;
}

/* ===== Helper: merge draft từ activeConfig + thêm cột mới nếu metadata có mà config chưa có ===== */
export function mergeDraft(active: TableConfig | null, groups: ColumnGroup[]): TableConfigColumn[] {
	if (!active) return [];
	const base = [...(active.columns ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
	const baseIdSet = new Set(base.map((x) => x.columnId));

	// thêm cột mới (nếu có) vào cuối theo default
	const defaults = buildDefaultColumns(groups);
	const toAppend = defaults.filter((d) => !baseIdSet.has(d.columnId));
	if (toAppend.length === 0) return base;

	const start = base.length ? Math.max(...base.map((x) => x.orderIndex)) + 1 : 0;
	toAppend.forEach((d, i) => (d.orderIndex = start + i));
	return [...base, ...toAppend];
}

/* ===== Helper: so sánh dirty (chỉ các field quan trọng) ===== */
export function simplify(arr: TableConfigColumn[]) {
	return [...arr]
		.sort((a, b) => a.orderIndex - b.orderIndex || a.columnId - b.columnId)
		.map((x) => ({
			columnId: x.columnId,
			selected: !!x.selected,
			visible: !!x.visible,
			orderIndex: x.orderIndex,
		}));
}