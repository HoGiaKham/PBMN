import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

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