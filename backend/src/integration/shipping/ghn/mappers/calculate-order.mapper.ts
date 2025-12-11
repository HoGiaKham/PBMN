import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { CalculateFeeDto } from "../dtos/calculate-fee.dto";
import { hasItems } from "src/common/helper/array.helper";
import { parseNumber } from "src/common/helper/number.helper";

/**
 * Mapper để convert payload sang format GHN API cho endpoint tính phí vận chuyển
 * Endpoint: /shiip/public-api/v2/shipping-order/soc
 */
export class CalculateOrderMapper {
  /**
   * Map CreateShipmentPayload hoặc CalculateFeeDto sang format GHN API cho tính phí
   *
   * Format GHN yêu cầu:
   * - from_district_id: number
   * - from_ward_code: string
   * - service_id: number
   * - service_type_id: number | null
   * - to_district_id: number
   * - to_ward_code: string
   * - height, length, weight, width: number
   * - insurance_value: number
   * - cod_failed_amount: number
   * - coupon: string | null
   * - items: array với name, quantity, height, weight, length, width
   */
  static toGHNCalculateFee(
    input: (CreateShipmentPayload | CalculateFeeDto) & {
      toDistrictId?: number | string;
      toWardCode?: string;
      fromDistrictId?: number | string;
      fromWardCode?: string;
      serviceId?: number;
      serviceTypeId?: number | null;
      insuranceValue?: number;
      codFailedAmount?: number;
      coupon?: string | null;
    },
  ) {
    // Xử lý từ CreateShipmentPayload
    if ("items" in input && "customer" in input && "pick" in input) {
      const payload = input as CreateShipmentPayload & {
        toDistrictId: number | string;
        toWardCode: string;
        fromDistrictId: number | string;
        fromWardCode: string;
        serviceId?: number;
        serviceTypeId?: number | null;
        insuranceValue?: number;
        codFailedAmount?: number;
        coupon?: string | null;
      };

      // Use case đã map IDs, chỉ cần lấy ra
      const toDistrictId = payload.toDistrictId;
      const toWardCode = payload.toWardCode;
      const fromDistrictId = payload.fromDistrictId;
      const fromWardCode = payload.fromWardCode;

      // Tính tổng weight từ items
      const totalWeight = payload.items.reduce(
        (sum, item) => sum + (item.weight || 0) * item.quantity,
        0,
      );

      // Lấy kích thước từ item đầu tiên hoặc dùng default
      const firstItem = payload.items[0];
      const itemDimensions =
        firstItem && firstItem.length && firstItem.width && firstItem.height
          ? {
              length: firstItem.length,
              width: firstItem.width,
              height: firstItem.height,
            }
          : { length: 20, width: 20, height: 20 };

      return {
        from_district_id: parseNumber(fromDistrictId, 0),
        from_ward_code: String(fromWardCode),
        service_id: payload.serviceId || undefined,
        service_type_id: payload.serviceTypeId ?? null,
        to_district_id: parseNumber(toDistrictId, 0),
        to_ward_code: String(toWardCode),
        height: itemDimensions.height,
        length: itemDimensions.length,
        weight: totalWeight,
        width: itemDimensions.width,
        insurance_value: payload.insuranceValue || 0,
        cod_failed_amount: payload.codFailedAmount || 0,
        coupon: payload.coupon ?? null,
        items: payload.items.map((item) => ({
          name: item.title, // CreateShipmentPayload uses title, map to name for GHN
          quantity: item.quantity,
          height: item.height || 20,
          weight: item.weight || 0,
          length: item.length || 20,
          width: item.width || 20,
        })),
      };
    }

    // Xử lý từ CalculateFeeDto
    const dto = input as CalculateFeeDto & {
      serviceId?: number;
      codFailedAmount?: number;
      coupon?: string | null;
    };

    return {
      from_district_id: dto.fromDistrictId,
      from_ward_code: dto.fromWardCode,
      service_id: dto.serviceId || undefined,
      service_type_id: dto.serviceTypeId ?? null,
      to_district_id: dto.toDistrictId,
      to_ward_code: dto.toWardCode,
      height: dto.height || 20,
      length: dto.length || 20,
      weight: dto.weight,
      width: dto.width || 20,
      insurance_value: dto.insuranceValue || 0,
      cod_failed_amount: dto.codFailedAmount || 0,
      coupon: dto.coupon ?? null,
      items: hasItems(dto.items)
        ? dto.items.map((item) => ({
            name: item.title, // CalculateFeeDto uses title, map to name for GHN
            quantity: item.quantity,
            height: item.height || 20,
            weight: item.weight || 0,
            length: item.length || 20,
            width: item.width || 20,
          }))
        : [],
    };
  }
}
