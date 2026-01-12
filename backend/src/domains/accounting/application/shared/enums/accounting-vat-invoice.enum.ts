/**
 * Trạng thái hóa đơn GTGT
 * Áp dụng cho HĐĐT theo NĐ 123 / TT 78
 */
export enum VatInvoiceStatus {
  ISSUED = "ISSUED",        // Hóa đơn gốc đã phát hành
  ADJUSTED = "ADJUSTED",    // Hóa đơn điều chỉnh
  REPLACED = "REPLACED",    // Hóa đơn thay thế
  CANCELED = "CANCELED",    // Hóa đơn đã bị hủy (trước khi kê khai)
}


/**
 * Nhà cung cấp hóa đơn điện tử
 */
export enum VatInvoiceProvider {
  MISA = "MISA",
  MEINVOICE = "MEINVOICE",
  VNPT = "VNPT",
  OTHER = "OTHER",
}