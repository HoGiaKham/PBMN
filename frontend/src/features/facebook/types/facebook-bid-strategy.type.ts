/**
 * Chiến lược đấu giá (dùng chung cho Campaign và Adset)
 * - LOWEST_COST_WITHOUT_CAP: Đấu giá thấp nhất, không giới hạn
 * - LOWEST_COST_WITH_BID_CAP: Đấu giá thấp nhất nhưng giới hạn giá thầu
 * - COST_CAP: Giữ giá trung bình ở mức mong muốn
 */
export enum BidStrategy {
  LOWEST_COST_WITHOUT_CAP = 'LOWEST_COST_WITHOUT_CAP',
  LOWEST_COST_WITH_BID_CAP = 'LOWEST_COST_WITH_BID_CAP',
  COST_CAP = 'COST_CAP',
}

export const BID_STRATEGY_LABELS: Record<BidStrategy, string> = {
  [BidStrategy.LOWEST_COST_WITHOUT_CAP]: 'Thấp nhất (không giới hạn)',
  [BidStrategy.LOWEST_COST_WITH_BID_CAP]: 'Thấp nhất + giới hạn giá thầu',
  [BidStrategy.COST_CAP]: 'Giữ chi phí trung bình (Cost Cap)',
};