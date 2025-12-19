export function getCurrentDateInTimezone(timeZone = "Asia/Ho_Chi_Minh") {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone, // ⬅️ Timezone ad account (ví dụ: 'Asia/Ho_Chi_Minh')
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  // en-CA → format mặc định là YYYY-MM-DD
  return formatter.format(new Date());
}

export function formatDateToYMD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Helper: format timestamp để thêm vào jobId tránh bị trùng job
 */
export function formatTimestampKeyForQueue(prefix = ""): string {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");

  const yy = now.getFullYear().toString().slice(-2);
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const hh = pad(now.getHours());
  const mi = pad(now.getMinutes());
  const ss = pad(now.getSeconds());

  const timestamp = `${yy}${mm}${dd}${hh}${mi}${ss}`;
  const micro = Math.floor(performance.now() * 1000) % 1000000;

  return `${prefix}${timestamp}${micro}`;
}

export function normalizeTimestampToDate(
  timestamp?: number | string | Date,
): Date {
  if (!timestamp) {
    return new Date();
  }

  if (timestamp instanceof Date) {
    return timestamp;
  }

  if (typeof timestamp === "number") {
    if (timestamp < 1_000_000_000_000) {
      return new Date(timestamp * 1000);
    }

    return new Date(timestamp);
  }

  const parsed = Date.parse(timestamp);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed);
  }

  return new Date();
}

/**
 * Parse message_time từ timestamp string (milliseconds) sang ISO string
 * @param messageTime Timestamp string (milliseconds) hoặc null/undefined
 * @returns ISO string của date, fallback về current time nếu không hợp lệ
 */
export function parseMessageTimeToISO(messageTime?: string | null): string {
  if (!messageTime) {
    return new Date().toISOString();
  }
  try {
    const timestamp = parseInt(messageTime);
    if (isNaN(timestamp)) {
      return new Date().toISOString();
    }
    return new Date(timestamp).toISOString();
  } catch {
    return new Date().toISOString();
  }
}
