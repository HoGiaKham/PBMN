export enum StockEntryType {
  IMPORT = 'IMPORT',         // Nhập hàng mua mới
  RETURN = 'RETURN',         // Nhập hàng hoàn trả
  TRANSFER = 'TRANSFER',     // Điều chuyển kho
  ADJUSTMENT = 'ADJUSTMENT', // Cân bằng kho (kiểm kê)
  EXPORT = 'EXPORT',         // Xuất bán theo đơn hàng
}