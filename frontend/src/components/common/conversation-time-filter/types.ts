export type TimePreset = "today" | "tomorrow" | "week" | "month" | "custom" | null

export interface TimeFilterState {
  preset: TimePreset
  fromDate: Date | null
  toDate: Date | null
}

