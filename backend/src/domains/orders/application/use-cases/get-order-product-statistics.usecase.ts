import { Inject, Injectable } from "@nestjs/common";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { GetOrderDto } from "../dto/get-order.dto";
import { convertLocalDateTimeToUtcIso } from "src/common/helper/timezone.helper";

export interface OrderProductStatisticItem {
  productId: string | null;
  title: string;
  subtitle: string | null;
  quantity: number;
}

@Injectable()
export class GetOrderProductStatisticsUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(payload: GetOrderDto, timezone: string): Promise<OrderProductStatisticItem[]> {
    const results = await this.orderRepository.getProductStatistics({
      status: payload.status,
      search: payload.search,
      customerSearch: payload.customerSearch,
      orderSearch: payload.orderSearch,
      shipmentSearch: payload.shipmentSearch,
      hasShipment: payload.hasShipment,
      shippingProvider: payload.shippingProvider,
      isPrinted: payload.isPrinted,
      hasVatInvoice: payload.hasVatInvoice,
      disableGenerateInvoice: payload.disableGenerateInvoice,
      productId: payload.productId,
      hasTaxCode: payload.hasTaxCode,
      fromDate: convertLocalDateTimeToUtcIso(payload.fromDate, timezone),
      toDate: convertLocalDateTimeToUtcIso(payload.toDate, timezone),
      flowId: payload.flowId,
    });

    return results.map((row: any) => ({
      productId: row.productId ?? null,
      title: row.title,
      subtitle: row.subtitle ?? null,
      quantity: Number(row.quantity) || 0,
    }));
  }
}

