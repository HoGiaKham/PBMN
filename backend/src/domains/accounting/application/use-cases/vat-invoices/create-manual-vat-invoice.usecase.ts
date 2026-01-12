import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingProviderFactory } from "src/application/accouting/factories/accounting-provider.factory";
import { SendVatInvoice } from "src/application/accouting/ports/payloads";
import { ErrorCodes } from "src/common/exceptions/error-codes";
import { AccountingIntegrationFlowEntity } from "src/domains/accounting/domain/entities/accounting-integration-flow.entity";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { AccountingConfigData } from "src/domains/integration-config/domain/types/integration-config.types";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { AccountingProvider, IntegrationType } from "src/shared/enums/integration.enums";
import { In, Repository } from "typeorm";
import { CreateManualVatInvoiceDto } from "../../dto/create-manual-vat-invoice.dto";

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
  ) { }

  async execute(
    dto: CreateManualVatInvoiceDto,
    user: User,
  ): Promise<HttpResult> {
    const orders = await this.orderRepository.find({
      where: {
        id: In(dto.orderIds),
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

    const ordersBySourceConfig = new Map<string, SendVatInvoice[]>();

    for (const order of orders) {
      const sourceConfigId = order.currentShipment?.metadata?.configId;

      if (!sourceConfigId) continue;

      if (!ordersBySourceConfig.has(sourceConfigId)) {
        ordersBySourceConfig.set(sourceConfigId, []);
      }

      ordersBySourceConfig.get(sourceConfigId)!.push(this.map(order));
    }

    const flows = await this.flowRepository.find({
      where: {
        sourceConfigId: In(Array.from(ordersBySourceConfig.keys())),
        isActive: true,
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

          const { invoiceType, invoiceTemplateNo } = flow.metadata.template.metadata;

          const provider = this.accountingFactory.getProviderByEnum(
            flow.targetConfig.provider as any as AccountingProvider
          );

          const resultFromProvider = await provider.sendVatInvoices({
            templateId: flow.metadata.template.id,
            templateType: invoiceType,
            templateCode: invoiceTemplateNo,
            config: accountingConfig.config as AccountingConfigData,
            orders: groupOrders,
          });

          if (resultFromProvider.success) {

            await this.orderRepository.update(groupOrders.map(order => order.orderId), {
              vatInvoicedAt: new Date(),
              updatedBy: user.id,
            });

            return {
              success: true,
              orderIds: resultFromProvider.orderIds,
            };
          }

          return {
            success: false,
            orderIds: resultFromProvider.orderIds,
          };
        },
      ),
    );

    return {
      success: true,
      data: result,
    };
  }

  private map(order: OrderEntity): SendVatInvoice {
    const items = order.items
      .map((item, index) => {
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
          quantity: weight / 1000,
          price: item.price,
          totalAmount: item.total,
          taxPercent: taxPercent,
          sortOrder: index + 1,
          sortOrderView: index + 1,
        };
      })
      .filter(
        (item): item is NonNullable<typeof item> => item !== null,
      );

    return {
      orderId: order.id,
      totalAmount: order.totalAmount,
      customerName: order.currentShipment?.customer?.name,
      customerPhone: order.currentShipment?.customer?.phone,
      paymentMethod: 'TM/CK',
      items: items,
    };

  }
} 
