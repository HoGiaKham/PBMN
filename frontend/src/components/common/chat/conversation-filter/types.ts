export type TimePreset =
  | "today"
  | "yesterday"
  | "week"
  | "previousWeek"
  | "tomorrow"
  | "month"
  | "previousMonth"
  | "custom"
  | null

export interface TimeFilterState {
  preset: TimePreset
  fromDate: Date | null
  toDate: Date | null
}
