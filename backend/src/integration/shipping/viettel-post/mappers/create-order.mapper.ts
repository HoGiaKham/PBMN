import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateOrderMapper {
  /**
   * Map CreateShipmentPayload sang format ViettelPost API
   * providerAddressId phải là số (VTP dùng IDs giống GHN)
   */
  static toViettelPost(input: CreateShipmentPayload) {
    // Tính tổng weight và lấy dimensions
    const totalWeight = input.items.reduce(
      (sum, item) => sum + item.weight * item.quantity,
      0,
    );
    const firstItem = input.items[0];
    const itemDimensions =
      firstItem && firstItem.length && firstItem.width && firstItem.height
        ? {
            length: firstItem.length,
            width: firstItem.width,
            height: firstItem.height,
          }
        : { length: 20, width: 20, height: 20 };

    return {
      ORDER_NUMBER: "", // Để trống, VTP tự gen
      GROUPADDRESS_ID: 1, // Default group
      CUS_ID: 0, // Default customer

      // Sender (Pickup) information
      SENDER_FULLNAME: input.pick.name,
      SENDER_ADDRESS: input.pick.address,
      SENDER_PHONE: input.pick.phone,
      SENDER_EMAIL: "",
      SENDER_WARD: parseInt(input.pick.providerWardId || "0") || 0,
      SENDER_DISTRICT: parseInt(input.pick.providerDistrictId || "0") || 0,
      SENDER_PROVINCE: parseInt(input.pick.providerProvinceId || "0") || 0,

      // Receiver (Customer) information
      RECEIVER_FULLNAME: input.customer.name,
      RECEIVER_ADDRESS: input.customer.address,
      RECEIVER_PHONE: input.customer.phone,
      RECEIVER_EMAIL: "",
      RECEIVER_WARD: parseInt(
        input.customer.providerWardId || input.customer.wardId || "0",
      ),
      RECEIVER_DISTRICT: parseInt(
        input.customer.providerDistrictId || input.customer.districtId || "0",
      ),
      RECEIVER_PROVINCE: parseInt(
        input.customer.providerProvinceId || input.customer.provinceId || "0",
      ),

      // Product information (dùng item đầu tiên làm đại diện)
      PRODUCT_NAME: firstItem?.title || "Hàng hóa",
      PRODUCT_DESCRIPTION: "",
      PRODUCT_QUANTITY: Math.floor(
        input.items.reduce((sum, item) => sum + item.quantity, 0),
      ),
      PRODUCT_PRICE: Math.floor(
        input.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      ),
      PRODUCT_WEIGHT: Math.floor(totalWeight),
      PRODUCT_LENGTH: Math.floor(itemDimensions.length),
      PRODUCT_WIDTH: Math.floor(itemDimensions.width),
      PRODUCT_HEIGHT: Math.floor(itemDimensions.height),
      PRODUCT_TYPE: "HH", // Hàng hóa

      // Order settings
      ORDER_PAYMENT: 3, // 3: Người nhận thanh toán
      ORDER_SERVICE: "VSL6", // Dịch vụ chuẩn
      ORDER_SERVICE_ADD: "",
      ORDER_VOUCHER: "",
      ORDER_NOTE: input.note || "",

      // Money collection (COD)
      MONEY_COLLECTION: Math.floor(input.codAmount || 0),
      MONEY_TOTALFEE: 0,
      MONEY_FEECOD: 0,
      MONEY_FEEVAS: 0,
      MONEY_FEEINSURRANCE: 0,
      MONEY_FEE: 0,
      MONEY_FEEOTHER: 0,
      MONEY_TOTALVAT: 0,
      MONEY_TOTAL: 0,

      // List items
      LIST_ITEM: input.items.map((item) => ({
        PRODUCT_NAME: item.title,
        PRODUCT_PRICE: Math.floor(item.price),
        PRODUCT_WEIGHT: Math.floor(item.weight || 0),
        PRODUCT_QUANTITY: Math.floor(item.quantity),
      })),
    };
  }
}
