import { vi } from "date-fns/locale"
import type { Locale } from "date-fns"

// Custom locale tiếng Việt với format tháng đẹp hơn
const monthNames = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
]

export const viCustom: Locale = {
  ...vi,
  localize: {
    ...vi.localize,
    month: (monthIndex: number) => monthNames[monthIndex],
  } as any,
}

