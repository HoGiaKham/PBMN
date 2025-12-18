/**
 * GHTK Webhook Payload
 * {
 *   "label_id": "S21178843.BO.MT17-04-N03.1619615140",
 *   "tracking_id": 1619615140,
 *   "partner_id": "38800",
 *   "status_id": 5,
 *   "action_time": "2025-12-18T14:02:33+07:00",
 *   "reason_code": "",
 *   "reason": "",
 *   "weight": 12,
 *   "fee": 66000,
 *   "pick_money": 1440000,
 *   "return_part_package": 0,
 *   "return_fee": 0
 * }
 */
export interface GHTKWebhookPayload {
  label_id: string; // Mã vận đơn (tracking number)
  tracking_id: number; // ID tracking
  partner_id: string; // ID đối tác
  status_id: number; // Trạng thái đơn hàng
  action_time: string; // Thời gian thay đổi trạng thái (ISO 8601)
  reason_code: string; // Mã lý do
  reason: string; // Lý do
  weight: number; // Trọng lượng (gram)
  fee: number; // Phí vận chuyển
  pick_money: number; // Tiền thu hộ (COD)
  return_part_package: number; // Số phần hàng trả lại
  return_fee: number; // Phí trả hàng
}

