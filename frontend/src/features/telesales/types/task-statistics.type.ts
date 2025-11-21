export interface TaskStatisticsByStatus {
  statusId: string
  statusLabel: string
  totalCount: number // Tổng số task theo status
  pendingInteractionCount: number // Số task chưa tương tác (is_pending_interaction = true)
}

export interface TaskStatistics {
  statistics: TaskStatisticsByStatus[]
}

