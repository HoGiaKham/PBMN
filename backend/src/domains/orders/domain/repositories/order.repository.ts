import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { OrderEntity } from "../entities/order.entity";
import { IOrderRepository } from "./order.repository.interface";
import { OrderStatus } from "src/shared/enums/order.enums";

@Injectable()
export class OrderRepository implements IOrderRepository {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly repository: Repository<OrderEntity>,
  ) { }

  async findAll(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string; // Deprecated: giữ lại để backward compatibility
    customerSearch?: string; // Tìm kiếm theo tên khách hàng hoặc số điện thoại
    orderSearch?: string; // Tìm kiếm theo mã đơn hàng, mã đơn ngoài, hoặc người tạo đơn
    shipmentSearch?: string; // Tìm kiếm theo mã vận đơn
    hasShipment?: boolean; // true: đã vận đơn, false: chưa vận đơn, undefined: tất cả
    shippingProvider?: string; // Filter theo đơn vị vận chuyển
    isPrinted?: boolean; // true: đã in vận đơn, false: chưa in vận đơn, undefined: tất cả
    hasVatInvoice?: boolean; // true: đã xuất hóa đơn, false: chưa xuất hóa đơn, undefined: tất cả
    disableGenerateInvoice?: boolean; // true: cần xuất hóa đơn thủ công, false: tự động tạo hóa đơn, undefined: tất cả
    productId?: string; // Filter theo sản phẩm (kiểm tra sản phẩm có trong order items)
    hasTaxCode?: boolean; // true: có mã số thuế, false: không có mã số thuế, undefined: tất cả
    fromDate?: string; // Filter theo ngày tạo (format: YYYY-MM-DD), chỉ lấy ngày, bỏ phần giờ
    toDate?: string; // Filter theo ngày tạo (format: YYYY-MM-DD), chỉ lấy ngày, bỏ phần giờ
    flowId?: string; // Filter theo nguồn dữ liệu
  }): Promise<{
    data: OrderEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const {
      page = 1,
      limit = 20,
      status,
      search,
      customerSearch,
      orderSearch,
      shipmentSearch,
      hasShipment,
      shippingProvider,
      isPrinted,
      hasVatInvoice,
      disableGenerateInvoice,
      productId,
      hasTaxCode,
      fromDate,
      toDate,
      flowId,
    } = params;
    const skip = (page - 1) * limit;

    // Chỉ join customer và currentShipment để lấy tên, không join items để giảm tải
    // Items sẽ được lấy khi xem detail
    const query = this.repository
      .createQueryBuilder("order")
      // .innerJoin("telesales_task", "telesalesTask", "telesalesTask.order_id = order.id")
      .select([
        "order.id",
        "order.orderNumber",
        "order.sourceOrderCode",
        "order.orderType",
        "order.conversationId",
        "order.sourcePlatformId",
        "order.externalOrderId",
        "order.channelId",
        "order.customerId",
        "order.customerPhone",
        "order.orderStatus",
        "order.statusChangedAt",
        "order.currentShipmentId",
        "order.lastShipmentId",
        "order.subtotal",
        "order.discount",
        "order.shippingFee",
        "order.tax",
        "order.totalAmount",
        "order.paymentStatus",
        "order.paymentMethod",
        "order.paidAmount",
        "order.paidAt",
        "order.codAmount",
        "order.shippingAddressLine",
        "order.shippingProvinceId",
        "order.shippingDistrictId",
        "order.shippingWardId",
        "order.shippingCountry",
        "order.totalWeight",
        "order.notes",
        "order.customerNote",
        "order.internalNotes",
        "order.isUrgent",
        "order.vatInvoicedAt",
        "order.vatInvoicedBy",
        "order.cancelReason",
        "order.isOldCustomer",
        "order.createdBy",
        "order.updatedBy",
        "order.assignedUserId",
        "order.importMetadata",
        "order.conversionMetadata",
        "order.isEditable",
        "order.needCheck",
        "order.deletedAt",
        "order.deletedBy",
        "order.createdAt",
        "order.updatedAt",
        "order.customerTaxCode",
      ])
      .leftJoin("order.customer", "customer")
      .addSelect(["customer.id", "customer.name", "customer.phones"])
      .leftJoinAndSelect("order.currentShipment", "currentShipment")
      .leftJoin("currentShipment.creator", "shipmentCreator")
      .addSelect(["shipmentCreator.id", "shipmentCreator.fullName"])
      .leftJoinAndSelect("order.lastShipment", "lastShipment")
      .leftJoin("lastShipment.creator", "lastShipmentCreator")
      .addSelect(["lastShipmentCreator.id", "lastShipmentCreator.fullName"])
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("telesales_task", "task", "task.order_id = order.id")
      .addSelect(["task.id", "task.flowId"]);

    if (status) {
      query.andWhere("order.orderStatus = :status", { status });
    }

    // Backward compatibility: nếu có search thì dùng logic cũ
    if (search) {
      query.andWhere(
        "(CAST(order.orderNumber AS TEXT) LIKE :search OR order.externalOrderId LIKE :search OR customer.name LIKE :search OR order.customerPhone LIKE :search OR EXISTS (SELECT 1 FROM jsonb_array_elements(customer.phones) AS phone_elem WHERE phone_elem->>'international' LIKE :search OR phone_elem->>'national' LIKE :search OR phone_elem->>'raw' LIKE :search) OR currentShipment.trackingNumber LIKE :search OR lastShipment.trackingNumber LIKE :search OR creator.fullName LIKE :search)",
        { search: `%${search}%` },
      );
    } else {
      // Tìm kiếm theo khách hàng (tên hoặc số điện thoại)
      if (customerSearch) {
        query.andWhere(
          "(customer.name LIKE :customerSearch OR order.customerPhone LIKE :customerSearch OR EXISTS (SELECT 1 FROM jsonb_array_elements(customer.phones) AS phone_elem WHERE phone_elem->>'international' LIKE :customerSearch OR phone_elem->>'national' LIKE :customerSearch OR phone_elem->>'raw' LIKE :customerSearch))",
          { customerSearch: `%${customerSearch}%` },
        );
      }

      // Tìm kiếm theo đơn hàng (mã đơn hàng, mã đơn ngoài, người tạo đơn)
      if (orderSearch) {
        query.andWhere(
          "(CAST(order.orderNumber AS TEXT) LIKE :orderSearch OR order.externalOrderId LIKE :orderSearch OR creator.fullName LIKE :orderSearch)",
          { orderSearch: `%${orderSearch}%` },
        );
      }

      // Tìm kiếm theo vận đơn (mã vận đơn)
      if (shipmentSearch) {
        query.andWhere(
          "(currentShipment.trackingNumber LIKE :shipmentSearch OR lastShipment.trackingNumber LIKE :shipmentSearch)",
          { shipmentSearch: `%${shipmentSearch}%` },
        );
      }
    }

    // Filter theo hasShipment: check currentShipment có trackingNumber hay không
    if (hasShipment !== undefined) {
      if (hasShipment) {
        // Đã vận đơn: currentShipment có trackingNumber
        query.andWhere(
          "currentShipment.trackingNumber IS NOT NULL AND currentShipment.trackingNumber != ''",
        );
      } else {
        // Chưa vận đơn: currentShipment không có trackingNumber hoặc null
        query.andWhere(
          "(currentShipment.id IS NULL OR currentShipment.trackingNumber IS NULL OR currentShipment.trackingNumber = '')",
        );
      }
    }

    // Filter theo shippingProvider
    if (shippingProvider) {
      query.andWhere("currentShipment.shippingProvider = :shippingProvider", {
        shippingProvider,
      });
    }

    // Filter theo isPrinted: check currentShipment có printedAt hay không
    if (isPrinted !== undefined) {
      if (isPrinted) {
        // Đã in vận đơn: currentShipment có printedAt
        query.andWhere("currentShipment.printedAt IS NOT NULL");
      } else {
        // Chưa in vận đơn: currentShipment không có printedAt hoặc null
        query.andWhere(
          "(currentShipment.id IS NULL OR currentShipment.printedAt IS NULL)",
        );
      }
    }

    // Filter theo hasVatInvoice: check order có vatInvoicedAt hay không
    if (hasVatInvoice !== undefined) {
      if (hasVatInvoice) {
        // Đã xuất hóa đơn: order có vatInvoicedAt
        query.andWhere("order.vatInvoicedAt IS NOT NULL");
      } else {
        // Chưa xuất hóa đơn: order không có vatInvoicedAt hoặc null
        query.andWhere("order.vatInvoicedAt IS NULL");
      }
    }

    // Filter theo disableGenerateInvoice: check order có disableGenerateInvoice hay không
    if (disableGenerateInvoice !== undefined) {
      if (disableGenerateInvoice) {
        // Cần xuất hóa đơn thủ công: disableGenerateInvoice = true
        query.andWhere("order.disableGenerateInvoice = :disableGenerateInvoice", { disableGenerateInvoice: true });
      } else {
        // Tự động tạo hóa đơn: disableGenerateInvoice = false hoặc null
        query.andWhere("(order.disableGenerateInvoice = :disableGenerateInvoice OR order.disableGenerateInvoice IS NULL)", { disableGenerateInvoice: false });
      }
    }

    // Filter theo hasTaxCode: check order có customerTaxCode hay không
    if (hasTaxCode !== undefined) {
      if (hasTaxCode) {
        // Có mã số thuế: customerTaxCode không null và không rỗng
        query.andWhere("order.customerTaxCode IS NOT NULL AND order.customerTaxCode != ''");
      } else {
        // Không có mã số thuế: customerTaxCode null hoặc rỗng
        query.andWhere("(order.customerTaxCode IS NULL OR order.customerTaxCode = '')");
      }
    }

    // Filter theo productId: check order có items chứa productId hay không
    // Dùng EXISTS để tối ưu performance, không cần join
    if (productId) {
      query.andWhere(
        "EXISTS (SELECT 1 FROM order_items items WHERE items.order_id = order.id AND items.product_id = :productId)",
        { productId },
      );
    }

    // Filter theo fromDate: chỉ lấy ngày, bỏ phần giờ
    // fromDate format: YYYY-MM-DD, set giờ về 00:00:00
    if (!customerSearch && !orderSearch && !shipmentSearch) {
      if (fromDate) {
        query.andWhere("order.createdAt >= :fromDate", { fromDate: fromDate });
      }

      // Filter theo toDate: chỉ lấy ngày, bỏ phần giờ
      // toDate format: YYYY-MM-DD, set giờ về 23:59:59.999
      if (toDate) {
        query.andWhere("order.createdAt < :toDate", { toDate: toDate });
      }
    }

    // Filter theo flowId
    if (flowId) {
      query.andWhere("task.flowId = :flowId", { flowId });
    }

    const total = await query.getCount();

    const data = await query
      .orderBy("order.createdAt", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return { data, total, page, limit };
  }

  async getProductStatistics(params: {
    status?: string;
    search?: string;
    customerSearch?: string;
    orderSearch?: string;
    shipmentSearch?: string;
    hasShipment?: boolean;
    shippingProvider?: string;
    isPrinted?: boolean;
    hasVatInvoice?: boolean;
    disableGenerateInvoice?: boolean;
    productId?: string;
    hasTaxCode?: boolean;
    fromDate?: string;
    toDate?: string;
    flowId?: string;
  }): Promise<
    Array<{
      productId: string | null;
      title: string;
      subtitle: string | null;
      quantity: string;
    }>
  > {
    const {
      status,
      search,
      customerSearch,
      orderSearch,
      shipmentSearch,
      hasShipment,
      shippingProvider,
      isPrinted,
      hasVatInvoice,
      disableGenerateInvoice,
      productId,
      hasTaxCode,
      fromDate,
      toDate,
      flowId,
    } = params;

    const query = this.repository
      .createQueryBuilder("order")
      .leftJoin("order.customer", "customer")
      .leftJoin("order.currentShipment", "currentShipment")
      .leftJoin("order.lastShipment", "lastShipment")
      .leftJoin("order.creator", "creator")
      .leftJoin("telesales_task", "task", "task.order_id = order.id")
      .leftJoin("order.items", "items");

    if (status) {
      query.andWhere("order.orderStatus = :status", { status });
    }

    if (search) {
      query.andWhere(
        "(CAST(order.orderNumber AS TEXT) LIKE :search OR order.externalOrderId LIKE :search OR customer.name LIKE :search OR order.customerPhone LIKE :search OR EXISTS (SELECT 1 FROM jsonb_array_elements(customer.phones) AS phone_elem WHERE phone_elem->>'international' LIKE :search OR phone_elem->>'national' LIKE :search OR phone_elem->>'raw' LIKE :search) OR currentShipment.trackingNumber LIKE :search OR lastShipment.trackingNumber LIKE :search OR creator.fullName LIKE :search)",
        { search: `%${search}%` },
      );
    } else {
      if (customerSearch) {
        query.andWhere(
          "(customer.name LIKE :customerSearch OR order.customerPhone LIKE :customerSearch OR EXISTS (SELECT 1 FROM jsonb_array_elements(customer.phones) AS phone_elem WHERE phone_elem->>'international' LIKE :customerSearch OR phone_elem->>'national' LIKE :customerSearch OR phone_elem->>'raw' LIKE :customerSearch))",
          { customerSearch: `%${customerSearch}%` },
        );
      }

      if (orderSearch) {
        query.andWhere(
          "(CAST(order.orderNumber AS TEXT) LIKE :orderSearch OR order.externalOrderId LIKE :orderSearch OR creator.fullName LIKE :orderSearch)",
          { orderSearch: `%${orderSearch}%` },
        );
      }

      if (shipmentSearch) {
        query.andWhere(
          "(currentShipment.trackingNumber LIKE :shipmentSearch OR lastShipment.trackingNumber LIKE :shipmentSearch)",
          { shipmentSearch: `%${shipmentSearch}%` },
        );
      }
    }

    if (hasShipment !== undefined) {
      if (hasShipment) {
        query.andWhere(
          "currentShipment.trackingNumber IS NOT NULL AND currentShipment.trackingNumber != ''",
        );
      } else {
        query.andWhere(
          "(currentShipment.id IS NULL OR currentShipment.trackingNumber IS NULL OR currentShipment.trackingNumber = '')",
        );
      }
    }

    if (shippingProvider) {
      query.andWhere("currentShipment.shippingProvider = :shippingProvider", {
        shippingProvider,
      });
    }

    if (isPrinted !== undefined) {
      if (isPrinted) {
        query.andWhere("currentShipment.printedAt IS NOT NULL");
      } else {
        query.andWhere("(currentShipment.id IS NULL OR currentShipment.printedAt IS NULL)");
      }
    }

    if (hasVatInvoice !== undefined) {
      if (hasVatInvoice) {
        query.andWhere("order.vatInvoicedAt IS NOT NULL");
      } else {
        query.andWhere("order.vatInvoicedAt IS NULL");
      }
    }

    if (disableGenerateInvoice !== undefined) {
      if (disableGenerateInvoice) {
        query.andWhere("order.disableGenerateInvoice = :disableGenerateInvoice", {
          disableGenerateInvoice: true,
        });
      } else {
        query.andWhere(
          "(order.disableGenerateInvoice = :disableGenerateInvoice OR order.disableGenerateInvoice IS NULL)",
          { disableGenerateInvoice: false },
        );
      }
    }

    if (hasTaxCode !== undefined) {
      if (hasTaxCode) {
        query.andWhere(
          "order.customerTaxCode IS NOT NULL AND order.customerTaxCode != ''",
        );
      } else {
        query.andWhere(
          "(order.customerTaxCode IS NULL OR order.customerTaxCode = '')",
        );
      }
    }

    if (productId) {
      query.andWhere(
        "EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = order.id AND oi.product_id = :productId)",
        { productId },
      );
    }

    if (!customerSearch && !orderSearch && !shipmentSearch) {
      if (fromDate) {
        query.andWhere("order.createdAt >= :fromDate", { fromDate });
      }
      if (toDate) {
        query.andWhere("order.createdAt < :toDate", { toDate });
      }
    }

    if (flowId) {
      query.andWhere("task.flowId = :flowId", { flowId });
    }

    const agg = query
      .select([
        "items.productId AS productId",
        "items.title AS title",
        "items.subtitle AS subtitle",
        "SUM(items.quantity) AS quantity",
      ])
      .groupBy("items.productId")
      .addGroupBy("items.title")
      .addGroupBy("items.subtitle");

    return agg.getRawMany();
  }

  async findById(id: string): Promise<OrderEntity | null> {
    return this.repository
      .createQueryBuilder("order")
      .select([
        "order.id",
        "order.orderNumber",
        "order.sourceOrderCode",
        "order.orderType",
        "order.conversationId",
        "order.sourcePlatformId",
        "order.externalOrderId",
        "order.channelId",
        "order.customerId",
        "order.customerPhone",
        "order.orderStatus",
        "order.statusChangedAt",
        "order.currentShipmentId",
        "order.lastShipmentId",
        "order.subtotal",
        "order.discount",
        "order.shippingFee",
        "order.tax",
        "order.totalAmount",
        "order.paymentStatus",
        "order.paymentMethod",
        "order.paidAmount",
        "order.paidAt",
        "order.codAmount",
        "order.shippingAddressLine",
        "order.shippingProvinceId",
        "order.shippingDistrictId",
        "order.shippingWardId",
        "order.shippingCountry",
        "order.totalWeight",
        "order.notes",
        "order.customerNote",
        "order.internalNotes",
        "order.isUrgent",
        "order.vatInvoicedAt",
        "order.vatInvoicedBy",
        "order.cancelReason",
        "order.isOldCustomer",
        "order.createdBy",
        "order.updatedBy",
        "order.assignedUserId",
        "order.importMetadata",
        "order.conversionMetadata",
        "order.isEditable",
        "order.needCheck",
        "order.deletedAt",
        "order.deletedBy",
        "order.createdAt",
        "order.updatedAt",
        "order.customerTaxCode",
        "order.disableGenerateInvoice",
      ])
      .leftJoin("order.customer", "customer")
      .addSelect([
        "customer.id",
        "customer.name",
        "customer.email",
        "customer.phones",
        "customer.source",
        "customer.type",
        "customer.status",
        "customer.addresses",
        "customer.notes",
        "customer.createdAt",
        "customer.updatedAt",
      ])
      .leftJoin("order.items", "items")
      .addSelect([
        "items.id",
        "items.orderId",
        "items.title",
        "items.subtitle",
        "items.taxName",
        "items.unit",
        "items.quantity",
        "items.price",
        "items.total",
        "items.weight",
        "items.length",
        "items.width",
        "items.height",
        "items.imageUrl",
        "items.sku",
        "items.productId",
        "items.variantId",
        "items.isGift",
        "items.discount",
        "items.importMetadata",
        "items.createdAt",
        "items.updatedAt",
      ])
      .leftJoin("items.variant", "variant")
      .addSelect([
        "variant.id",
        "variant.name",
      ])
      .leftJoin("order.currentShipment", "currentShipment")
      .addSelect([
        "currentShipment.id",
        "currentShipment.orderId",
        "currentShipment.trackingNumber",
        "currentShipment.needCheck",
        "currentShipment.shippingProvider",
        "currentShipment.shippingMethod",
        "currentShipment.status",
        "currentShipment.statusChangedAt",
        "currentShipment.printedAt",
        "currentShipment.reasonDeliveryFailed",
        "currentShipment.providerShippingStatus",
        "currentShipment.customer",
        "currentShipment.pick",
        "currentShipment.notes",
        "currentShipment.cancelReason",
        "currentShipment.codAmount",
        "currentShipment.metadata",
        "currentShipment.createdBy",
        "currentShipment.createdAt",
        "currentShipment.updatedAt",
      ])
      .leftJoin("currentShipment.items", "currentShipmentItems")
      .addSelect([
        "currentShipmentItems.id",
        "currentShipmentItems.shipmentId",
        "currentShipmentItems.orderItemId",
        "currentShipmentItems.title",
        "currentShipmentItems.subtitle",
        "currentShipmentItems.quantity",
        "currentShipmentItems.price",
        "currentShipmentItems.weight",
        "currentShipmentItems.length",
        "currentShipmentItems.width",
        "currentShipmentItems.height",
        "currentShipmentItems.sku",
        "currentShipmentItems.productId",
        "currentShipmentItems.variantId",
        "currentShipmentItems.imageUrl",
        "currentShipmentItems.createdAt",
        "currentShipmentItems.updatedAt",
      ])
      .leftJoin("currentShipment.creator", "shipmentCreator")
      .addSelect(["shipmentCreator.id", "shipmentCreator.fullName"])
      .leftJoin("order.lastShipment", "lastShipment")
      .addSelect([
        "lastShipment.id",
        "lastShipment.orderId",
        "lastShipment.trackingNumber",
        "lastShipment.needCheck",
        "lastShipment.shippingProvider",
        "lastShipment.shippingMethod",
        "lastShipment.status",
        "lastShipment.statusChangedAt",
        "lastShipment.printedAt",
        "lastShipment.reasonDeliveryFailed",
        "lastShipment.providerShippingStatus",
        "lastShipment.customer",
        "lastShipment.pick",
        "lastShipment.notes",
        "lastShipment.cancelReason",
        "lastShipment.codAmount",
        "lastShipment.metadata",
        "lastShipment.createdBy",
        "lastShipment.createdAt",
        "lastShipment.updatedAt",
      ])
      .leftJoin("lastShipment.creator", "lastShipmentCreator")
      .addSelect(["lastShipmentCreator.id", "lastShipmentCreator.fullName"])
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"])
      .leftJoin("order.assignedUser", "assignedUser")
      .addSelect(["assignedUser.id", "assignedUser.fullName"])
      .where("order.id = :id", { id })
      .getOne();
  }

  async findByConversationId(conversationId: string): Promise<OrderEntity[]> {
    return this.repository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoinAndSelect("order.items", "items")
      .leftJoinAndSelect("order.currentShipment", "currentShipment")
      .leftJoin("currentShipment.creator", "shipmentCreator")
      .addSelect(["shipmentCreator.id", "shipmentCreator.fullName"])
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"])
      .where("order.conversationId = :conversationId", { conversationId })
      .orderBy("order.createdAt", "DESC")
      .getMany();
  }

  async findByCustomerId(customerId: string): Promise<OrderEntity[]> {
    return this.repository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoinAndSelect("order.items", "items")
      .leftJoinAndSelect("order.currentShipment", "currentShipment")
      .leftJoin("currentShipment.creator", "shipmentCreator")
      .addSelect(["shipmentCreator.id", "shipmentCreator.fullName"])
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"])
      .where("order.customerId = :customerId", { customerId })
      .orderBy("order.createdAt", "DESC")
      .getMany();
  }

  async lookupOrders(params: {
    phone?: string;
    psid?: string;
    conversationId?: string;
  }): Promise<OrderEntity[]> {
    const { phone, psid, conversationId } = params;

    if (!phone && !psid && !conversationId) {
      return [];
    }

    const queryBuilder = this.repository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoinAndSelect("order.items", "items")
      .leftJoinAndSelect("order.currentShipment", "currentShipment")
      .leftJoin("currentShipment.creator", "shipmentCreator")
      .addSelect(["shipmentCreator.id", "shipmentCreator.fullName"])
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"]);

    const conditions: string[] = [];
    const parameters: Record<string, any> = {};

    if (conversationId) {
      conditions.push("order.conversationId = :conversationId");
      parameters.conversationId = conversationId;
    }

    if (psid) {
      parameters.psid = psid;
      const psidConditions: string[] = [
        "order.sourcePlatformId = :psid",
        `EXISTS (
          SELECT 1 
          FROM jsonb_array_elements(customer.metadata->'sources') AS source_elem
          WHERE source_elem->>'psid' = CAST(:psid AS text)
        )`,
      ];
      conditions.push(`(${psidConditions.join(" OR ")})`);
    }

    if (phone) {
      parameters.phone = phone;
      const phoneConditions: string[] = [
        "order.customerPhone = :phone",
        `EXISTS (
          SELECT 1 
          FROM jsonb_array_elements(customer.phones) AS phone_elem
          WHERE phone_elem->>'international' = CAST(:phone AS text) 
             OR phone_elem->>'national' = CAST(:phone AS text)
        )`,
      ];
      conditions.push(`(${phoneConditions.join(" OR ")})`);
    }

    if (conditions.length > 0) {
      queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);
    }

    return queryBuilder.orderBy("order.createdAt", "DESC").getMany();
  }

  async create(data: Partial<OrderEntity>): Promise<OrderEntity> {
    const order = this.repository.create(data);
    return this.repository.save(order);
  }

  async update(id: string, data: Partial<OrderEntity>): Promise<OrderEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Order with id ${id} not found after update`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    // Soft delete: sử dụng softRemove thay vì delete
    const order = await this.repository.findOne({ where: { id } });
    if (!order) {
      throw new Error(`Order with id ${id} not found`);
    }
    await this.repository.softRemove(order);
  }

  async getStatistics(params: {
    search?: string; // Deprecated: giữ lại để backward compatibility
    customerSearch?: string;
    orderSearch?: string;
    shipmentSearch?: string;
  }): Promise<Array<{ status: string; count: string }>> {
    const { search, customerSearch, orderSearch, shipmentSearch } = params;

    const query = this.repository
      .createQueryBuilder("order")
      .leftJoin("order.creator", "creator")
      .leftJoin("order.customer", "customer")
      .leftJoin("order.currentShipment", "currentShipment")
      .leftJoin("order.lastShipment", "lastShipment")
      .select("order.orderStatus", "status")
      .addSelect("COUNT(order.id)", "count")
      .groupBy("order.orderStatus");

    // Backward compatibility: nếu có search thì dùng logic cũ
    if (search) {
      query.andWhere(
        "(CAST(order.orderNumber AS TEXT) LIKE :search OR order.externalOrderId LIKE :search OR creator.fullName LIKE :search OR order.customerPhone LIKE :search OR EXISTS (SELECT 1 FROM jsonb_array_elements(customer.phones) AS phone_elem WHERE phone_elem->>'international' LIKE :search OR phone_elem->>'national' LIKE :search OR phone_elem->>'raw' LIKE :search) OR currentShipment.trackingNumber LIKE :search OR lastShipment.trackingNumber LIKE :search)",
        { search: `%${search}%` },
      );
    } else {
      // Tìm kiếm theo khách hàng
      if (customerSearch) {
        query.andWhere(
          "(customer.name LIKE :customerSearch OR order.customerPhone LIKE :customerSearch OR EXISTS (SELECT 1 FROM jsonb_array_elements(customer.phones) AS phone_elem WHERE phone_elem->>'international' LIKE :customerSearch OR phone_elem->>'national' LIKE :customerSearch OR phone_elem->>'raw' LIKE :customerSearch))",
          { customerSearch: `%${customerSearch}%` },
        );
      }

      // Tìm kiếm theo đơn hàng
      if (orderSearch) {
        query.andWhere(
          "(CAST(order.orderNumber AS TEXT) LIKE :orderSearch OR order.externalOrderId LIKE :orderSearch OR creator.fullName LIKE :orderSearch)",
          { orderSearch: `%${orderSearch}%` },
        );
      }

      // Tìm kiếm theo vận đơn
      if (shipmentSearch) {
        query.andWhere(
          "(currentShipment.trackingNumber LIKE :shipmentSearch OR lastShipment.trackingNumber LIKE :shipmentSearch)",
          { shipmentSearch: `%${shipmentSearch}%` },
        );
      }
    }

    return query.getRawMany<{ status: string; count: string }>();
  }

  async getDashboardStats(params: { start: Date; end: Date }): Promise<{
    orderCount: string;
    totalAmount: string;
    productCount: string;
  }> {
    const { start, end } = params;

    const result = await this.repository
      .createQueryBuilder("order")
      .leftJoin("order.items", "items")
      .select("COUNT(DISTINCT order.id)", "orderCount")
      .addSelect("COALESCE(SUM(order.totalAmount), 0)", "totalAmount")
      .addSelect("COALESCE(SUM(items.quantity), 0)", "productCount")
      .where("order.createdAt >= :start", { start })
      .andWhere("order.createdAt <= :end", { end })
      .getRawOne<{
        orderCount: string;
        totalAmount: string;
        productCount: string;
      }>();

    return (
      result || {
        orderCount: "0",
        totalAmount: "0",
        productCount: "0",
      }
    );
  }

  async hasOrderByPhonesOrConversationId(
    phones?: Array<{ international?: string; national?: string; raw?: string }>,
    conversationId?: string,
  ): Promise<boolean> {
    // Phải có ít nhất 1 trong 2: phones hoặc conversationId
    if ((!phones || phones.length === 0) && !conversationId) {
      return false;
    }

    const queryBuilder = this.repository.createQueryBuilder("order");
    const orConditions: string[] = [];

    // Điều kiện 1: Tìm theo customerPhone (international, national, hoặc raw)
    if (phones && phones.length > 0) {
      const phoneConditions: string[] = [];

      phones.forEach((phone, index) => {
        const conditions: string[] = [];

        if (phone.international) {
          conditions.push(`order.customerPhone = :phoneInt${index}`);
          queryBuilder.setParameter(`phoneInt${index}`, phone.international);
        }

        if (phone.national) {
          conditions.push(`order.customerPhone = :phoneNat${index}`);
          queryBuilder.setParameter(`phoneNat${index}`, phone.national);
        }

        if (phone.raw) {
          conditions.push(`order.customerPhone = :phoneRaw${index}`);
          queryBuilder.setParameter(`phoneRaw${index}`, phone.raw);
        }

        if (conditions.length > 0) {
          phoneConditions.push(`(${conditions.join(" OR ")})`);
        }
      });

      if (phoneConditions.length > 0) {
        orConditions.push(`(${phoneConditions.join(" OR ")})`);
      }
    }

    // Điều kiện 2: Tìm theo conversationId
    if (conversationId) {
      orConditions.push("order.conversationId = :conversationId");
      queryBuilder.setParameter("conversationId", conversationId);
    }

    // Phải có ít nhất 1 điều kiện
    if (orConditions.length === 0) {
      return false;
    }

    // WHERE (phone conditions OR conversationId)
    queryBuilder.where(`(${orConditions.join(" OR ")})`);

    // Filter: Chỉ lấy order có status COMPLETED hoặc DELIVERED (đã hoàn tất hoặc đã giao)
    queryBuilder.andWhere("order.orderStatus IN (:...statuses)", {
      statuses: [OrderStatus.COMPLETED, OrderStatus.DELIVERED],
    });

    // Query nhanh: chỉ select 1 để check existence
    queryBuilder.select("1");
    queryBuilder.limit(1);

    const result = await queryBuilder.getRawOne();
    return !!result;
  }
}
