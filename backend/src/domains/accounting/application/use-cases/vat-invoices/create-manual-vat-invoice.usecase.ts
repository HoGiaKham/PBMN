import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingProviderFactory } from "src/application/accouting/factories/accounting-provider.factory";
import { SendVatInvoice } from "src/application/accouting/ports/payloads";
import { ErrorCodes } from "src/common/exceptions/error-codes";
import { AccountingIntegrationFlowEntity } from "src/domains/accounting/domain/entities/accounting-integration-flow.entity";
import { AccountingVatInvoiceHistoryEntity } from "src/domains/accounting/domain/entities/accounting-vat-invoice-history.entity";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { AccountingConfigData } from "src/domains/integration-config/domain/types/integration-config.types";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { AccountingProvider, IntegrationType } from "src/shared/enums/integration.enums";
import { In, IsNull, Repository } from "typeorm";
import { CreateManualVatInvoiceDto } from "../../dto/create-manual-vat-invoice.dto";
import { OrderItemEntity } from "src/domains/orders/domain/entities/order-item.entity";
import { ProductAccessoryEntity } from "src/domains/products/domain/entities/product-accessory.entity";
import { generateUuidV7 } from "src/shared/utils/uuid.util";

type InvoiceItemResult = {
  id: string;
  success: boolean;
  message?: string;
};

type GroupTaskResult = {
  successOrders: InvoiceItemResult[];
  failedOrders: InvoiceItemResult[];
};

@Injectable()
export class CreateManualVatInvoiceUseCase {
  constructor(
    @Inject(AccountingProviderFactory)
    private readonly accountingFactory: AccountingProviderFactory,

    @InjectRepository(OrderEntity)
    private readonly orderRepository: Repository<OrderEntity>,

    @InjectRepository(IntegrationConfigEntity)
    private readonly integrationRepository: Repository<IntegrationConfigEntity>,

    @InjectRepository(AccountingIntegrationFlowEntity)
    private readonly flowRepository: Repository<AccountingIntegrationFlowEntity>,

    @InjectRepository(ProductAccessoryEntity)
    private readonly productAccessoryRepository: Repository<ProductAccessoryEntity>,

    @InjectRepository(AccountingVatInvoiceHistoryEntity)
    private readonly historyRepository: Repository<AccountingVatInvoiceHistoryEntity>,
  ) { }

  async execute(
    dto: CreateManualVatInvoiceDto,
    user: User | null = null,
  ): Promise<HttpResult<GroupTaskResult>> {

    // Nếu có user thì không kiểm tra disableGenerateInvoice
    const orders = await this.orderRepository.find({
      where: {
        id: In(dto.orderIds),
        disableGenerateInvoice: user ? undefined : false,
        // orderStatus: OrderStatus.DELIVERED
      },
      relations: [
        "customer",
        "items",
        "items.variant",
        "items.product",
        "currentShipment",
        "shippingProvince",
        "shippingDistrict",
        "shippingWard",
      ],
    });

    if (orders.length !== dto.orderIds.length) {
      throw new NotFoundException({
        code: ErrorCodes.RESOURCE_NOT_FOUND,
        message: "Một hoặc nhiều đơn hàng không tồn tại",
      });
    }

    // Collect all product IDs and variant IDs from order items
    const productIds = new Set<string>();
    const variantIds = new Set<string>();

    for (const order of orders) {
      for (const item of order.items) {
        if (item.productId) {
          productIds.add(item.productId);
        }
        if (item.variantId) {
          variantIds.add(item.variantId);
        }
      }
    }

    // Load all accessories for products and variants in one query
    const allAccessories: ProductAccessoryEntity[] = [];

    if (productIds.size > 0) {
      // Load accessories for products (mainVariantId is null)
      const productAccessories = await this.productAccessoryRepository.find({
        where: {
          mainProductId: In(Array.from(productIds)),
          mainVariantId: IsNull(),
        },
        relations: [
          "accessoryProduct",
          "accessoryVariant",
          "accessoryProduct.category",
        ],
      });
      allAccessories.push(...productAccessories);
    }

    if (variantIds.size > 0) {
      // Load accessories for variants
      const variantAccessories = await this.productAccessoryRepository.find({
        where: {
          mainVariantId: In(Array.from(variantIds)),
        },
        relations: [
          "accessoryProduct",
          "accessoryVariant",
          "accessoryProduct.category",
        ],
      });
      allAccessories.push(...variantAccessories);
    }

    // Create maps for quick lookup
    // Map: productId -> accessories (for product-level accessories)
    const accessoriesByProductId = new Map<string, ProductAccessoryEntity[]>();
    // Map: variantId -> accessories (for variant-level accessories)
    const accessoriesByVariantId = new Map<string, ProductAccessoryEntity[]>();

    for (const accessory of allAccessories) {
      if (accessory.mainVariantId) {
        // Variant-level accessory
        if (!accessoriesByVariantId.has(accessory.mainVariantId)) {
          accessoriesByVariantId.set(accessory.mainVariantId, []);
        }
        accessoriesByVariantId.get(accessory.mainVariantId)!.push(accessory);
      } else {
        // Product-level accessory
        if (!accessoriesByProductId.has(accessory.mainProductId)) {
          accessoriesByProductId.set(accessory.mainProductId, []);
        }
        accessoriesByProductId.get(accessory.mainProductId)!.push(accessory);
      }
    }

    const ordersBySourceConfig = new Map<string, SendVatInvoice[]>();

    for (const order of orders) {
      const sourceConfigId = order.currentShipment?.metadata?.configId;

      if (!sourceConfigId) continue;

      if (!ordersBySourceConfig.has(sourceConfigId)) {
        ordersBySourceConfig.set(sourceConfigId, []);
      }

      ordersBySourceConfig.get(sourceConfigId)!.push(
        this.map(order, accessoriesByProductId, accessoriesByVariantId),
      );
    }

    const flows = await this.flowRepository.find({
      where: {
        sourceConfigId: In(Array.from(ordersBySourceConfig.keys())),
        isActive: user ? undefined : true,
      },
      relations: ["sourceConfig", "targetConfig"],
    });

    const defaultFlow = await this.flowRepository.findOne({
      where: {
        isDefault: true,
        isActive: true,
      },
    });

    const flowBySourceConfig = new Map<string, typeof flows[number]>();

    for (const flow of flows) {
      if (!flow.sourceConfigId) continue;
      flowBySourceConfig.set(flow.sourceConfigId, flow);
    }

    const result = await Promise.allSettled(
      Array.from(ordersBySourceConfig.entries()).map(
        async ([sourceConfigId, groupOrders]) => {
          let flow = flowBySourceConfig.get(sourceConfigId);

          if (!flow) {
            flow = defaultFlow || undefined;
          }

          if (!flow) return;

          if (!flow.metadata?.template?.id) return;

          const accountingConfig = await this.integrationRepository.findOne({
            where: {
              id: flow.targetConfigId,
              type: IntegrationType.ACCOUNTING,
              isActive: true,
            },
          });

          if (!accountingConfig) return;

          // Đã được kiểm tra ở trên, nên flow.metadata và flow.metadata.template chắc chắn tồn tại
          const templateId = flow.metadata?.template?.id;
          const templateMetadata = flow.metadata?.template?.metadata;

          if (!templateId || !templateMetadata) return;

          const { invoiceType, invoiceTemplateNo } = templateMetadata;

          const provider = this.accountingFactory.getProviderByEnum(
            flow.targetConfig.provider as any as AccountingProvider
          );

          let resultFromProvider;

          try {
            resultFromProvider = await provider.sendVatInvoices({
              templateId: templateId,
              templateType: invoiceType,
              templateCode: invoiceTemplateNo,
              config: accountingConfig.config as AccountingConfigData,
              orders: groupOrders,
            });

            const successOrders = resultFromProvider.results.filter(r => r.success);
            const failedOrders = resultFromProvider.results.filter(r => !r.success);

            // Ghi lịch sử hàng loạt cho các đơn hàng thành công
            const successHistoryRecords = successOrders.map((result) =>
              this.historyRepository.create({
                orderId: result.id,
                success: true,
                message: result.message || 'Xuất hóa đơn thành công',
                provider: flow.targetConfig.provider,
                flowId: flow.id,
                templateId: templateId,
                templateCode: invoiceTemplateNo,
                createdBy: user?.id,
                metadata: {
                  templateType: invoiceType,
                  sourceConfigId: sourceConfigId,
                },
              })
            );

            // Ghi lịch sử hàng loạt cho các đơn hàng thất bại
            const failedHistoryRecords = failedOrders.map((result) =>
              this.historyRepository.create({
                orderId: result.id,
                success: false,
                message: result.message || 'Xuất hóa đơn thất bại',
                errorCode: result.errorCode || ErrorCodes.OPERATION_FAILED,
                provider: flow.targetConfig.provider,
                flowId: flow.id,
                templateId: templateId,
                templateCode: invoiceTemplateNo,
                createdBy: user?.id,
                metadata: {
                  templateType: invoiceType,
                  sourceConfigId: sourceConfigId,
                },
              })
            );

            // Lưu tất cả lịch sử vào database (batch insert)
            const allHistoryRecords = [...successHistoryRecords, ...failedHistoryRecords];
            if (allHistoryRecords.length > 0) {
              await this.historyRepository.save(allHistoryRecords);
            }

            if (successOrders.length > 0) {
              await this.orderRepository.update(successOrders.map(order => order.id), {
                vatInvoicedAt: new Date(),
                vatInvoicedBy: user?.id,
                updatedBy: user?.id,
              });
            }

            return {
              success: successOrders.length > 0,
              successOrders,
              failedOrders,
            };
          } catch (error: any) {
            // Ghi lịch sử hàng loạt cho tất cả đơn hàng trong group khi có exception
            const errorMessage = error?.message || 'Lỗi khi gọi provider xuất hóa đơn';
            const errorCode = error?.code || ErrorCodes.OPERATION_FAILED;

            const errorHistoryRecords = groupOrders.map((order) =>
              this.historyRepository.create({
                orderId: order.orderId,
                success: false,
                message: errorMessage,
                errorCode: errorCode,
                provider: flow.targetConfig.provider,
                flowId: flow.id,
                templateId: templateId,
                templateCode: invoiceTemplateNo,
                createdBy: user?.id,
                metadata: {
                  templateType: invoiceType,
                  sourceConfigId: sourceConfigId,
                  error: error?.stack || error,
                },
              })
            );

            // Lưu lịch sử lỗi vào database (batch insert)
            if (errorHistoryRecords.length > 0) {
              await this.historyRepository.save(errorHistoryRecords);
            }

            // Return kết quả thất bại cho tất cả đơn hàng
            const failedOrders = groupOrders.map(order => ({
              id: order.orderId,
              success: false,
              message: errorMessage,
            }));

            return {
              success: false,
              successOrders: [],
              failedOrders,
            };
          }
        },
      ),
    );

    const summary: GroupTaskResult = {
      successOrders: [],
      failedOrders: [],
    };

    for (const r of result) {
      if (r.status !== 'fulfilled' || !r.value) continue;

      summary.successOrders.push(...(r.value.successOrders || []));
      summary.failedOrders.push(...(r.value.failedOrders || []));
    }

    return {
      success: true,
      data: summary,
    };
  }

  private map(
    order: OrderEntity,
    accessoriesByProductId: Map<string, ProductAccessoryEntity[]>,
    accessoriesByVariantId: Map<string, ProductAccessoryEntity[]>,
  ): SendVatInvoice {
    // Map order items
    const items = order.items
      .map((item, index) => this.mapOrderItem(order, item, index))
      .filter(
        (item): item is NonNullable<typeof item> => item !== null,
      );

    // Collect accessories for this order's items
    const accessoryItems: SendVatInvoice['items'] = [];
    let accessoryIndex = items.length;

    for (const orderItem of order.items) {
      if (!orderItem.productId) continue;

      // Priority: variant-level accessories > product-level accessories
      let accessories: ProductAccessoryEntity[] = [];
      if (orderItem.variantId) {
        accessories = accessoriesByVariantId.get(orderItem.variantId) || [];
      }
      // Fallback to product-level accessories if no variant-level accessories
      if (accessories.length === 0) {
        accessories = accessoriesByProductId.get(orderItem.productId) || [];
      }

      for (const accessory of accessories) {
        // Calculate quantity: accessory quantity * order item quantity
        const accessoryQuantity = accessory.quantity * orderItem.quantity;

        const accessoryItem = this.mapAccessoryItem(
          order,
          accessory,
          accessoryIndex,
          accessoryQuantity,
        );

        if (accessoryItem) {
          accessoryItems.push(accessoryItem);
          accessoryIndex++;
        }
      }
    }

    return {
      orderId: order.id,
      totalAmount: order.totalAmount,
      customerName: order.currentShipment?.customer?.name,
      customerPhone: order.currentShipment?.customer?.phone,
      paymentMethod: 'TM/CK',
      trackingNumber: order.currentShipment?.trackingNumber,
      discountAmount: order.discount ?? 0,
      items: [...items, ...accessoryItems],
    };
  }

  private mapOrderItem(order: OrderEntity, item: OrderItemEntity, index: number): SendVatInvoice['items'][number] {

    const code = item.variant?.code ?? item.product?.code;
    const name = item.variant?.taxName ?? item.product?.taxName;
    const unit = item.variant?.unit ?? item.product?.unit;
    const taxPercent = item.variant?.taxPercent ?? item.product?.taxPercent;
    const weight = item.variant?.weight || item.product?.weight;

    if (!order.currentShipment?.metadata?.configId) {
      throw new BadRequestException(`Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: Không tìm thấy cấu hình kế toán`);
    }

    if (!code) {
      throw new BadRequestException(`Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: ${item.title} thiếu mã hàng hóa`);
    }

    if (!name) {
      throw new BadRequestException(`Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: ${item.title} thiếu tên hàng hóa`);
    }

    if (!unit) {
      throw new BadRequestException(`Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: ${item.title} thiếu đơn vị tính`);
    }

    if (taxPercent == null || taxPercent === undefined) {
      throw new BadRequestException(`Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: ${item.title} thiếu thuế suất`);
    }

    if (weight === null || weight === undefined) {
      throw new BadRequestException(`Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: ${item.title} thiếu trọng lượng`);
    }

    return {
      orderId: item.orderId,
      id: item.id,
      type: item.isGift ? 2 : 1,
      code: code,
      name: name,
      unit: unit,
      quantity: weight / 1000 * item.quantity,
      discount: Number(item.discount),
      price: Number(item.price),
      totalAmount: Number(item.total),
      taxPercent: Number(taxPercent),
      sortOrder: index + 1,
      sortOrderView: index + 1,
    };
  }

  private mapAccessoryItem(
    order: OrderEntity,
    accessory: ProductAccessoryEntity,
    index: number,
    quantity: number,
  ): SendVatInvoice['items'][number] | null {
    // Use variant if available, otherwise use product
    const product = accessory.accessoryVariant || accessory.accessoryProduct;

    if (!product) {
      return null;
    }

    const code = accessory.accessoryVariant?.code ?? accessory.accessoryProduct?.code;
    const name = accessory.accessoryVariant?.taxName ?? accessory.accessoryProduct?.taxName;
    const unit = accessory.accessoryVariant?.unit ?? accessory.accessoryProduct?.unit;
    const taxPercent = accessory.accessoryVariant?.taxPercent ?? accessory.accessoryProduct?.taxPercent;
    const weight = accessory.accessoryVariant?.weight ?? accessory.accessoryProduct?.weight;
    const price = accessory.accessoryVariant?.price ?? accessory.accessoryProduct?.price ?? 0;

    if (!order.currentShipment?.metadata?.configId) {
      throw new BadRequestException(
        `Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: Không tìm thấy cấu hình kế toán`,
      );
    }

    if (!code) {
      throw new BadRequestException(
        `Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: Sản phẩm đi kèm thiếu mã hàng hóa`,
      );
    }

    if (!name) {
      throw new BadRequestException(
        `Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: Sản phẩm đi kèm thiếu tên hàng hóa`,
      );
    }

    if (!unit) {
      throw new BadRequestException(
        `Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: Sản phẩm đi kèm thiếu đơn vị tính`,
      );
    }

    if (taxPercent == null || taxPercent === undefined) {
      throw new BadRequestException(
        `Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: Sản phẩm đi kèm thiếu thuế suất`,
      );
    }

    if (weight === null || weight === undefined) {
      throw new BadRequestException(
        `Đơn hàng ${order.currentShipment?.trackingNumber} xảy ra lỗi: Sản phẩm đi kèm thiếu trọng lượng`,
      );
    }

    // Calculate total amount: price * quantity (in kg)
    const quantityInKg = (weight * quantity) / 1000;
    const totalAmount = price * quantity;

    return {
      orderId: order.id,
      id: generateUuidV7(),
      type: 2, // isGift = true for accessories
      code: code,
      name: name,
      unit: unit,
      quantity: quantityInKg,
      price: price,
      discount: 0,
      totalAmount: totalAmount,
      taxPercent: taxPercent,
      sortOrder: index + 1,
      sortOrderView: index + 1,
    };
  }
} 
