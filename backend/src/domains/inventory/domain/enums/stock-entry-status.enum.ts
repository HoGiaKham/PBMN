export enum StockEntryStatus {
  COMPLETED = "COMPLETED", // Hoàn thành (Cộng kho ngay)
  PENDING = "PENDING",     // Chờ duyệt (Chưa cộng kho)
  CANCELLED = "CANCELLED"  // Đã hủy
}