import { OrderStatus, ShipmentStatus } from "src/shared/enums/order.enums";

/**
 * Mapping ShipmentStatus sang label tiếng Việt
 */
const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  [ShipmentStatus.DRAFT]: "Nháp",
  [ShipmentStatus.PENDING]: "Chờ xử lý",
  [ShipmentStatus.PICKING]: "Đang lấy hàng",
  [ShipmentStatus.PICKED]: "Đã lấy hàng",
  [ShipmentStatus.DELIVERING]: "Đang vận chuyển/giao",
  [ShipmentStatus.DELIVERED]: "Đã giao",
  [ShipmentStatus.FAILED_DELIVERY]: "Giao thất bại",
  [ShipmentStatus.RETURNING]: "Đang hoàn",
  [ShipmentStatus.RETURNED]: "Đã hoàn",
  [ShipmentStatus.CANCELLED]: "Đã hủy",
};

/**
 * Mapping OrderStatus sang label tiếng Việt
 */
const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.NEW]: "Mới",
  [OrderStatus.CONFIRMED]: "Đã xác nhận",
  [OrderStatus.PENDING_SHIPMENT]: "Đã tạo vận đơn",
  [OrderStatus.DELIVERED]: "Đã giao",
  [OrderStatus.FAILED_DELIVERY]: "Giao thất bại",
  [OrderStatus.RETURNED]: "Đã hoàn",
  [OrderStatus.COMPLETED]: "Hoàn tất",
  [OrderStatus.CANCELLED]: "Đã hủy",
};

/**
 * Lấy label từ ShipmentStatus
 */
export function getShipmentStatusLabel(status: ShipmentStatus): string {
  return SHIPMENT_STATUS_LABELS[status] || status;
}

/**
 * Lấy label từ OrderStatus
 */
export function getOrderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status] || status;
}

/**
 * Mapping từ GHN status sang ShipmentStatus nội bộ
 * Nếu status không có trong mapping, trả về null (không update)
 */
export function mapGHNStatusToShipmentStatus(
  ghnStatus: string,
): ShipmentStatus | null {
  const statusMap: Record<string, ShipmentStatus> = {
    // GHN status -> Internal status
    ready_to_pick: ShipmentStatus.PENDING,
    picking: ShipmentStatus.PICKING,
    picked: ShipmentStatus.PICKED,
    storing: ShipmentStatus.DELIVERING,
    delivering: ShipmentStatus.DELIVERING,
    delivered: ShipmentStatus.DELIVERED,
    delivery_fail: ShipmentStatus.FAILED_DELIVERY,
    return: ShipmentStatus.RETURNING,
    returned: ShipmentStatus.RETURNED,
    cancel: ShipmentStatus.CANCELLED,
    cancelled: ShipmentStatus.CANCELLED,
  };

  // Normalize status (lowercase, trim)
  const normalizedStatus = ghnStatus?.toLowerCase().trim();
  return statusMap[normalizedStatus] || null;
}

/**
 * Mapping từ Viettel Post status (ORDER_STATUS) sang ShipmentStatus nội bộ
 * Nếu status không có trong mapping, trả về null (không update)
 */
export function mapViettelPostStatusToShipmentStatus(
  status: number,
): ShipmentStatus | null {
  const statusMap: Record<number, ShipmentStatus> = {
    101: ShipmentStatus.CANCELLED, // ViettelPost hủy đơn hàng
    107: ShipmentStatus.CANCELLED, // Đối tác yêu cầu hủy
    201: ShipmentStatus.CANCELLED, // Hủy nhập phiếu gửi
    501: ShipmentStatus.DELIVERED, // Phát thành công
    503: ShipmentStatus.CANCELLED, // Hủy/Hoàn theo yêu cầu KH
    504: ShipmentStatus.RETURNED, // Chuyển trả người gửi
  };

  return statusMap[status] || null;
}

/**
 * Mapping từ GHTK status (status_id) sang ShipmentStatus nội bộ
 * Nếu status không có trong mapping, trả về null (không update)
 * 
 * GHTK Status Reference:
 * -1: Hủy đơn hàng
 * 1: Chưa tiếp nhận
 * 2: Đã tiếp nhận
 * 3: Đã lấy hàng/Đã nhập kho
 * 4: Đã điều phối giao hàng/Đang giao hàng
 * 5: Đã giao hàng/Chưa đối soát
 * 6: Đã đối soát
 * 7: Không lấy được hàng
 * 8: Hoãn lấy hàng
 * 9: Không giao được hàng
 * 10: Delay giao hàng
 * 11: Đã đối soát công nợ trả hàng
 * 12: Đã điều phối lấy hàng/Đang lấy hàng
 * 13: Đơn hàng bồi hoàn
 * 20: Đang trả hàng (COD cầm hàng đi trả)
 * 21: Đã trả hàng (COD đã trả xong hàng)
 * 123: Shipper báo đã lấy hàng
 * 127: Shipper (nhân viên lấy/giao hàng) báo không lấy được hàng
 * 128: Shipper báo delay lấy hàng
 * 45: Shipper báo đã giao hàng
 * 49: Shipper báo không giao được giao hàng
 * 410: Shipper báo delay giao hàng
 */
export function mapGHTKStatusToShipmentStatus(
  statusId: number,
): ShipmentStatus | null {
  const statusMap: Record<number, ShipmentStatus> = {
    // Hủy đơn
    [-1]: ShipmentStatus.CANCELLED, // Hủy đơn hàng

    // Chờ xử lý / Đã tiếp nhận
    [1]: ShipmentStatus.PENDING, // Chưa tiếp nhận
    [2]: ShipmentStatus.PENDING, // Đã tiếp nhận
    [8]: ShipmentStatus.PENDING, // Hoãn lấy hàng
    [128]: ShipmentStatus.PENDING, // Shipper báo delay lấy hàng

    // Đang lấy hàng
    [12]: ShipmentStatus.PICKING, // Đã điều phối lấy hàng/Đang lấy hàng

    // Đã lấy hàng
    [3]: ShipmentStatus.PICKED, // Đã lấy hàng/Đã nhập kho
    [123]: ShipmentStatus.PICKED, // Shipper báo đã lấy hàng

    // Đang giao hàng
    [4]: ShipmentStatus.DELIVERING, // Đã điều phối giao hàng/Đang giao hàng
    [10]: ShipmentStatus.DELIVERING, // Delay giao hàng
    [410]: ShipmentStatus.DELIVERING, // Shipper báo delay giao hàng

    // Đã giao hàng
    [5]: ShipmentStatus.DELIVERED, // Đã giao hàng/Chưa đối soát
    [6]: ShipmentStatus.DELIVERED, // Đã đối soát
    [45]: ShipmentStatus.DELIVERED, // Shipper báo đã giao hàng

    // Giao thất bại
    [7]: ShipmentStatus.FAILED_DELIVERY, // Không lấy được hàng
    [9]: ShipmentStatus.FAILED_DELIVERY, // Không giao được hàng
    [49]: ShipmentStatus.FAILED_DELIVERY, // Shipper báo không giao được giao hàng
    [127]: ShipmentStatus.FAILED_DELIVERY, // Shipper báo không lấy được hàng

    // Đang trả hàng
    [20]: ShipmentStatus.RETURNING, // Đang trả hàng (COD cầm hàng đi trả)

    // Đã trả hàng / Hoàn hàng
    [11]: ShipmentStatus.RETURNED, // Đã đối soát công nợ trả hàng
    [13]: ShipmentStatus.RETURNED, // Đơn hàng bồi hoàn
    [21]: ShipmentStatus.RETURNED, // Đã trả hàng (COD đã trả xong hàng)
  };

  return statusMap[statusId] || null;
}

/**
 * GHTK Status Labels
 */
const GHTK_STATUS_LABELS: Record<number, string> = {
  [-1]: "Hủy đơn hàng",
  [1]: "Chưa tiếp nhận",
  [2]: "Đã tiếp nhận",
  [3]: "Đã lấy hàng/Đã nhập kho",
  [4]: "Đã điều phối giao hàng/Đang giao hàng",
  [5]: "Đã giao hàng/Chưa đối soát",
  [6]: "Đã đối soát",
  [7]: "Không lấy được hàng",
  [8]: "Hoãn lấy hàng",
  [9]: "Không giao được hàng",
  [10]: "Delay giao hàng",
  [11]: "Đã đối soát công nợ trả hàng",
  [12]: "Đã điều phối lấy hàng/Đang lấy hàng",
  [13]: "Đơn hàng bồi hoàn",
  [20]: "Đang trả hàng (COD cầm hàng đi trả)",
  [21]: "Đã trả hàng (COD đã trả xong hàng)",
  [123]: "Shipper báo đã lấy hàng",
  [127]: "Shipper báo không lấy được hàng",
  [128]: "Shipper báo delay lấy hàng",
  [45]: "Shipper báo đã giao hàng",
  [49]: "Shipper báo không giao được giao hàng",
  [410]: "Shipper báo delay giao hàng",
};

/**
 * Map shipping provider status sang internal status và label
 * @param provider - Tên provider: "viettel_post" | "ghtk" | "ghn"
 * @param status - Status từ provider (string cho GHN, number cho GHTK/Viettel Post)
 * @param providerStatusLabel - Label từ provider (optional, sẽ dùng nếu không có mapping)
 * @returns Object chứa mappedStatus, mappedStatusLabel, và providerStatusLabel
 */
export function mapShippingProviderStatus(
  provider: "viettel_post" | "ghtk" | "ghn",
  status: string | number,
  providerStatusLabel?: string | null,
): {
  mappedStatus: ShipmentStatus | null;
  mappedStatusLabel: string | null;
  providerStatusLabel: string | null;
} {
  let mappedStatus: ShipmentStatus | null = null;
  let finalProviderStatusLabel: string | null = null;

  // Map status dựa trên provider
  switch (provider) {
    case "viettel_post":
      mappedStatus = mapViettelPostStatusToShipmentStatus(
        status as number,
      );
      finalProviderStatusLabel = providerStatusLabel || null;
      break;

    case "ghtk":
      mappedStatus = mapGHTKStatusToShipmentStatus(status as number);
      finalProviderStatusLabel =
        providerStatusLabel ||
        GHTK_STATUS_LABELS[status as number] ||
        `Status ${status}`;
      break;

    case "ghn":
      mappedStatus = mapGHNStatusToShipmentStatus(status as string);
      finalProviderStatusLabel = providerStatusLabel || null;
      break;
  }

  // Tạo mappedStatusLabel từ mappedStatus
  const mappedStatusLabel = mappedStatus
    ? getShipmentStatusLabel(mappedStatus)
    : null;

  return {
    mappedStatus,
    mappedStatusLabel,
    providerStatusLabel: finalProviderStatusLabel,
  };
}

