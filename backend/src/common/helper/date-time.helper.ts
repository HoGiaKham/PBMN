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
