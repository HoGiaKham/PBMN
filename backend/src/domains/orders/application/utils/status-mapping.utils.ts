import { OrderStatus, ShipmentStatus, ShippingProvider } from "src/shared/enums/order.enums";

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
export function getShipmentStatusLabel(status?: ShipmentStatus): string {
  if (!status) return "-";
  return SHIPMENT_STATUS_LABELS[status] || "-";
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
    // ===== PENDING =====
    ready_to_pick: ShipmentStatus.PENDING, // Vừa tạo vận đơn

    // ===== PICKING =====
    picking: ShipmentStatus.PICKING, // Shipper tới lấy
    money_collect_picking: ShipmentStatus.PICKING, // Shipper làm việc với seller

    // ===== PICKED =====
    picked: ShipmentStatus.PICKED, // Đã lấy hàng

    // ===== DELIVERING =====
    storing: ShipmentStatus.DELIVERING, // Vào kho GHN
    transporting: ShipmentStatus.DELIVERING, // Trung chuyển
    sorting: ShipmentStatus.DELIVERING, // Phân loại kho
    delivering: ShipmentStatus.DELIVERING, // Đang giao
    money_collect_delivering: ShipmentStatus.DELIVERING, // Làm việc với người nhận

    // ===== DELIVERED =====
    delivered: ShipmentStatus.DELIVERED, // Giao thành công

    // ===== FAILED DELIVERY =====
    delivery_fail: ShipmentStatus.FAILED_DELIVERY, // Giao thất bại
    waiting_to_return: ShipmentStatus.FAILED_DELIVERY, // Chờ giao lại / chờ hoàn

    // ===== RETURNING =====
    return: ShipmentStatus.RETURNING, // Chờ hoàn
    return_transporting: ShipmentStatus.RETURNING, // Trung chuyển hoàn
    return_sorting: ShipmentStatus.RETURNING, // Phân loại hoàn
    returning: ShipmentStatus.RETURNING, // Shipper hoàn hàng
    return_fail: ShipmentStatus.RETURNING, // Hoàn thất bại

    // ===== RETURNED =====
    returned: ShipmentStatus.RETURNED, // Hoàn thành công

    // ===== CANCELLED =====
    cancel: ShipmentStatus.CANCELLED, // Hủy
    cancelled: ShipmentStatus.CANCELLED, // Hủy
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
    // ===== DRAFT =====
    [-100]: ShipmentStatus.DRAFT, // Vận đơn mới tạo, chưa gửi

    // ===== PENDING =====
    [100]: ShipmentStatus.PENDING, // ViettelPost nhận đơn
    [102]: ShipmentStatus.PENDING, // Đang xử lý

    // ===== PICKING =====
    [103]: ShipmentStatus.PICKING, // Đưa đến bưu cục
    [104]: ShipmentStatus.PICKING, // Bưu tá chuẩn bị phát

    // ===== PICKED =====
    [105]: ShipmentStatus.PICKED, // Bưu tá đã nhận hàng

    // ===== DELIVERING =====
    [200]: ShipmentStatus.DELIVERING, // Nhận từ bưu tá
    [202]: ShipmentStatus.DELIVERING, // Điều chỉnh phiếu gửi
    [300]: ShipmentStatus.DELIVERING, // Đóng hồ sơ giao
    [320]: ShipmentStatus.DELIVERING, // Trung chuyển
    [400]: ShipmentStatus.DELIVERING, // Nhận hồ sơ đến

    [500]: ShipmentStatus.DELIVERING, // Giao cho bưu tá
    [508]: ShipmentStatus.DELIVERING, // Đang giao
    [509]: ShipmentStatus.DELIVERING, // Giao sang bưu cục khác
    [550]: ShipmentStatus.DELIVERING, // Yêu cầu phát lại

    // ===== DELIVERED =====
    [501]: ShipmentStatus.DELIVERED, // Giao thành công

    // ===== FAILED DELIVERY =====
    [506]: ShipmentStatus.FAILED_DELIVERY, // Không có người nhận
    [507]: ShipmentStatus.FAILED_DELIVERY, // KH tự đến lấy

    // ===== RETURNING =====
    [502]: ShipmentStatus.RETURNING, // Hoàn về bưu cục nhận
    [505]: ShipmentStatus.RETURNING, // Lưu kho chờ hoàn
    [515]: ShipmentStatus.RETURNING, // Chờ duyệt hoàn

    // ===== RETURNED =====
    [504]: ShipmentStatus.RETURNED, // Hoàn thành công

    // ===== CANCELLED =====
    [101]: ShipmentStatus.CANCELLED, // ViettelPost yêu cầu hủy
    [107]: ShipmentStatus.CANCELLED, // Đối tác yêu cầu hủy
    [201]: ShipmentStatus.CANCELLED, // Hủy phiếu gửi
    [503]: ShipmentStatus.CANCELLED, // KH yêu cầu hủy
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
 * GHN Status Labels
 */
export const GHN_STATUS_LABELS: Record<string, string> = {
  // ===== PENDING =====
  ready_to_pick: "Vừa tạo vận đơn",

  // ===== PICKING =====
  picking: "Shipper đang tới lấy hàng",
  money_collect_picking: "Shipper làm việc với người gửi",

  // ===== PICKED =====
  picked: "Đã lấy hàng",

  // ===== DELIVERING =====
  storing: "Hàng vào kho GHN",
  transporting: "Đang trung chuyển",
  sorting: "Đang phân loại kho",
  delivering: "Đang giao hàng",
  money_collect_delivering: "Shipper làm việc với người nhận",

  // ===== DELIVERED =====
  delivered: "Giao hàng thành công",

  // ===== FAILED DELIVERY =====
  delivery_fail: "Giao hàng thất bại",
  waiting_to_return: "Chờ hoàn hàng",

  // ===== RETURNING =====
  return: "Chờ hoàn hàng",
  return_transporting: "Đang trung chuyển hoàn",
  return_sorting: "Đang phân loại hoàn",
  returning: "Shipper đang hoàn hàng",
  return_fail: "Hoàn hàng thất bại",

  // ===== RETURNED =====
  returned: "Hoàn hàng thành công",

  // ===== CANCELLED =====
  cancel: "Đơn hàng đã hủy",
  cancelled: "Đơn hàng đã hủy",
};

/**
 * Viettel Post Status Labels
 */
export const VIETTEL_POST_STATUS_LABELS: Record<number, string> = {
  // ===== DRAFT =====
  [-100]: "Vận đơn mới tạo, chưa gửi",

  // ===== PENDING =====
  [100]: "Viettel Post đã nhận đơn",
  [102]: "Đang xử lý đơn hàng",

  // ===== PICKING =====
  [103]: "Đưa hàng đến bưu cục",
  [104]: "Bưu tá chuẩn bị lấy hàng",

  // ===== PICKED =====
  [105]: "Bưu tá đã nhận hàng",

  // ===== DELIVERING =====
  [200]: "Nhận hàng từ bưu tá",
  [202]: "Điều chỉnh phiếu gửi",
  [300]: "Đóng hồ sơ giao",
  [320]: "Đang trung chuyển",
  [400]: "Nhận hồ sơ đến",

  [500]: "Giao hàng cho bưu tá",
  [508]: "Đang giao hàng",
  [509]: "Chuyển sang bưu cục khác",
  [550]: "Yêu cầu phát lại",

  // ===== DELIVERED =====
  [501]: "Giao hàng thành công",

  // ===== FAILED DELIVERY =====
  [506]: "Không có người nhận",
  [507]: "Khách hàng tự đến lấy",

  // ===== RETURNING =====
  [502]: "Hoàn hàng về bưu cục nhận",
  [505]: "Lưu kho chờ hoàn",
  [515]: "Chờ duyệt hoàn hàng",

  // ===== RETURNED =====
  [504]: "Hoàn hàng thành công",

  // ===== CANCELLED =====
  [101]: "Viettel Post yêu cầu hủy",
  [107]: "Đối tác yêu cầu hủy",
  [201]: "Hủy phiếu gửi",
  [503]: "Khách hàng yêu cầu hủy",
};

/**
 * Map shipping provider status sang internal status và label
 * @param provider - Tên provider: "viettel_post" | "ghtk" | "ghn"
 * @param status - Status từ provider (string cho GHN, number cho GHTK/Viettel Post)
 * @param providerStatusLabel - Label từ provider (optional, sẽ dùng nếu không có mapping)
 * @returns Object chứa mappedStatus, mappedStatusLabel, và providerStatusLabel
 */
export function mapShippingProviderStatus(
  provider: ShippingProvider,
  status: string | number,
): {
  mappedStatus: ShipmentStatus | null;
  mappedStatusLabel: string | null;
  providerStatusLabel: string | null;
} {
  let mappedStatus: ShipmentStatus | null = null;
  let finalProviderStatusLabel: string | null = null;

  // Map status dựa trên provider
  switch (provider) {
    case ShippingProvider.VIETTEL_POST:
      mappedStatus = mapViettelPostStatusToShipmentStatus(status as number);
      finalProviderStatusLabel = VIETTEL_POST_STATUS_LABELS[status as number];
      break;

    case ShippingProvider.GHTK:
      mappedStatus = mapGHTKStatusToShipmentStatus(status as number);
      finalProviderStatusLabel = GHTK_STATUS_LABELS[status as number];
      break;

    case ShippingProvider.GHN:
      mappedStatus = mapGHNStatusToShipmentStatus(status as string);
      finalProviderStatusLabel = GHN_STATUS_LABELS[status as string];
      break;
  }

  // Tạo mappedStatusLabel từ mappedStatus
  const mappedStatusLabel = getShipmentStatusLabel(mappedStatus || undefined);

  return {
    mappedStatus,
    mappedStatusLabel,
    providerStatusLabel: finalProviderStatusLabel,
  };
}
