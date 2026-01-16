import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

/**
 * Kiểm tra client có gửi giờ phút giây hay không
 */
function hasTime(value: string): boolean {
	return value.includes(':');
}

/**
 * Convert LOCAL datetime (client) → UTC Date
 *
 * RULE:
 * - Client gửi date only → startOf / endOf day
 * - Client gửi datetime → giữ nguyên giờ, chỉ đổi timezone
 *
 * @param fromDate ISO string (local)
 * @param toDate   ISO string (local)
 * @param tz       IANA timezone (vd: Asia/Ho_Chi_Minh)
 */
export function buildUtcRange(
	fromDate?: string,
	toDate?: string,
	tz: string = 'UTC',
): {
	start?: Date;
	end?: Date;
} {
	let start: Date | undefined;
	let end: Date | undefined;

	if (fromDate) {
		const d = dayjs.tz(fromDate, tz);

		start = hasTime(fromDate)
			? d.utc().toDate()
			: d.startOf('day').utc().toDate();
	}

	if (toDate) {
		const d = dayjs.tz(toDate, tz);

		end = hasTime(toDate)
			? d.utc().toDate()
			: d.endOf('day').utc().toDate();
	}

	return { start, end };
}

/**
 * Convert LOCAL date/datetime → UTC Date
 *
 * RULE:
 * - Client gửi date only → startOf day (00:00:00 local)
 * - Client gửi datetime → giữ nguyên giờ, chỉ đổi timezone
 *
 * @param value ISO string (local)
 * @param tz    IANA timezone (vd: Asia/Ho_Chi_Minh)
 */
export function buildUtcDate(
	value?: string,
	tz: string = 'UTC',
): Date | undefined {
	if (!value) return undefined;

	const d = dayjs.tz(value, tz);

	return hasTime(value)
		? d.utc().toDate()
		: d.startOf('day').utc().toDate();
}

export type DayBoundary = 'start' | 'end';

/**
 * Convert LOCAL date → UTC Date theo boundary
 *
 * @param value YYYY-MM-DD (local)
 * @param tz    IANA timezone
 * @param mode  'start' | 'end'
 */
export function buildUtcDateByBoundary(
  value: string,
  tz: string = 'UTC',
  mode: DayBoundary,
): Date {
  const d = dayjs.tz(value, tz);

  return mode === 'start'
    ? d.startOf('day').utc().toDate()
    : d.endOf('day').utc().toDate();
}

/**
 * Convert LOCAL datetime → UTC Date
 *
 * RULE:
 * - Client LUÔN gửi datetime đầy đủ (YYYY-MM-DD HH:mm:ss) → giữ nguyên giờ phút giây, chỉ chuyển timezone sang UTC
 *
 * @param value ISO string (local) - datetime đầy đủ
 * @param tz    IANA timezone (vd: Asia/Ho_Chi_Minh)
 * @returns     Date object (UTC) hoặc null nếu value không hợp lệ
 */
export function convertLocalDateToUtc(
	value: string,
	tz: string = 'UTC',
): Date | null {
	if (!value) return null;

	try {
		const d = dayjs.tz(value, tz);

		// Kiểm tra nếu date không hợp lệ
		if (!d.isValid()) return null;

		// Giữ nguyên giờ phút giây, chỉ chuyển timezone sang UTC
		return d.utc().toDate();
	} catch {
		return null;
	}
}

/**
 * Convert LOCAL datetime → UTC ISO string
 * 
 * Client đã xử lý startOfDay/endOfDay rồi, backend chỉ cần convert timezone
 * Giữ nguyên giờ phút giây, chỉ chuyển timezone sang UTC
 *
 * @param value ISO string (local) - datetime đầy đủ từ client
 * @param tz    IANA timezone (vd: Asia/Ho_Chi_Minh)
 * @returns     ISO string (UTC) hoặc undefined nếu value không hợp lệ
 */
export function convertLocalDateTimeToUtcIso(
	value: string | undefined,
	tz: string = 'UTC',
): string | undefined {
	if (!value) return undefined;

	try {
		const d = dayjs.tz(value, tz);

		// Kiểm tra nếu date không hợp lệ
		if (!d.isValid()) return undefined;

		// Giữ nguyên giờ phút giây, chỉ chuyển timezone sang UTC
		return d.utc().toISOString();
	} catch {
		return undefined;
	}
}