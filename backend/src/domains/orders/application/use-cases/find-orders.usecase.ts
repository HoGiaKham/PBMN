import { Inject, Injectable } from "@nestjs/common";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { OrderEntity } from "../../domain/entities/order.entity";
import { GetOrderDto } from "../dto/get-order.dto";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { convertLocalDateTimeToUtcIso } from "src/common/helper/timezone.helper";

@Injectable()
export class FindOrdersUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(payload: GetOrderDto, timezone: string): Promise<PaginatedResult<OrderEntity>> {
    const result = await this.orderRepository.findAll({
      page: payload.page,
      limit: payload.limit,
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
      flowId: payload.flowId
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
