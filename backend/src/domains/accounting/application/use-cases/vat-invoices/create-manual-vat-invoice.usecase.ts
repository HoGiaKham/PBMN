import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingProviderFactory } from "src/application/accouting/factories/accounting-provider.factory";
import { SendVatInvoicesPayload } from "src/application/accouting/ports/payloads";
import { AccountingIntegrationFlowEntity } from "src/domains/accounting/domain/entities/accounting-integration-flow.entity";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { AccountingConfigData } from "src/domains/integration-config/domain/types/integration-config.types";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { AccountingProvider, IntegrationType } from "src/shared/enums/integration.enums";
import { OrderStatus } from "src/shared/enums/order.enums";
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
      where: { id: In(dto.orderIds), orderStatus: OrderStatus.DELIVERED },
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

    // const orders = await this.orderRepository
    //   .createQueryBuilder("o")
    //   .leftJoinAndSelect("o.customer", "customer")
    //   .leftJoinAndSelect("o.items", "items")
    //   .leftJoinAndSelect("o.shippingProvince", "province")
    //   .leftJoinAndSelect("o.shippingDistrict", "district")
    //   .leftJoinAndSelect("o.shippingWard", "ward")
    //   .where("o.id IN (:...ids)", { ids: dto.orderIds })
    //   .andWhere("o.orderStatus = :status", {
    //     status: OrderStatus.DELIVERED,
    //   })
    //   .getMany();

    if (orders.length !== dto.orderIds.length) {
      throw new NotFoundException("Một hoặc nhiều đơn hàng không tồn tại");
    }

    // const sourceConfigId = orders[0].currentShipment?.metadata?.configId;

    // if (!sourceConfigId) {
    //   throw new NotFoundException("Không tìm thấy source config từ shipment");
    // }

    // const flow = await this.flowRepository.findOne({
    //   where: {
    //     sourceConfigId,
    //     isActive: true,
    //   },
    //   relations: [
    //     "sourceConfig",
    //     "targetConfig",
    //   ],
    // });

    // if (!flow) {
    //   throw new NotFoundException("Không tìm thấy accounting flow phù hợp");
    // }

    const accountingConfig = await this.integrationRepository.findOne({
      where: {
        id: '019b9c5f-8d51-7075-18d5-b40c3c024d43',
        //  flow.targetConfigId,
        type: IntegrationType.ACCOUNTING,
        isActive: true,
      },
    });

    if (!accountingConfig) {
      throw new NotFoundException("Không tìm thấy cấu hình kế toán");
    }

    const payload = this.map(
      orders,
      user.fullName,
      accountingConfig,
    );

    const provider = this.accountingFactory.getProviderByEnum(
      // flow.targetConfig.provider as any as AccountingProvider
      AccountingProvider.MISA
    );

    const result = await provider.sendVatInvoices(payload);

    return {
      success: true,
      data: result,
    };
  }

  private map(
    orders: OrderEntity[],
    createdBy: string,
    integration: IntegrationConfigEntity,
  ): SendVatInvoicesPayload {
    const config = integration.config as AccountingConfigData;

    return {
      configId: integration.id,
      config: config,

      orders: orders.map((order) => {
        const items = order.items
          .map((item, index) => {
            const code = item.variant?.code ?? item.product?.code;
            const name = item.variant?.taxName ?? item.product?.taxName;
            const unit = item.variant?.unit ?? item.product?.unit;
            const taxPercent = item.variant?.taxPercent ?? item.product?.taxPercent;
            const weight = item.variant?.weight || item.product?.weight;

            if (!code || !name || !unit || (weight === null || weight === undefined) || taxPercent == null) {
              return null;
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
          paymentMethod: 'TM/CK',
          items: items,
        };
      }),
    };
  }

}
