export type TimePreset = "today" | "yesterday" | "week" | "tomorrow" | "month" | "custom" | null

export interface TimeFilterState {
  preset: TimePreset
  fromDate: Date | null
  toDate: Date | null
}
