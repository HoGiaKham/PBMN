import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  UseGuards
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { CalculateMultipleShippingFeeDto } from "../../application/dto/calculate-multiple-shipping-fee.dto";
import { CalculateShippingFeeDto } from "../../application/dto/calculate-shipping-fee.dto";
import { CancelShipmentDto } from "../../application/dto/cancel-shipment.dto";
import { CreateOrUpdateShipmentDto } from "../../application/dto/create-or-update-shipment.dto";
import { CalculateMultipleShippingFeeUseCase } from "../../application/use-cases/calculate-multiple-shipping-fee.usecase";
import { CalculateShippingFeeUseCase } from "../../application/use-cases/calculate-shipping-fee.usecase";
import { CancelShipmentUseCase } from "../../application/use-cases/cancel-shipment.usecase";
import { CreateOrUpdateShipmentUseCase } from "../../application/use-cases/create-or-update-shipment.usecase";
import { PrintShipmentLabelUseCase } from "../../application/use-cases/print-shipment-label.usecase";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { PrintShipmentLabelDto } from "../../application/dto/print-shipment-label.dto";

@Controller("orders/shipments")
@UseGuards(JwtAuthGuard)
export class OrderShipmentsController {
  constructor(      private readonly calculateShippingFee: CalculateShippingFeeUseCase,
    private readonly calculateMultipleShippingFee: CalculateMultipleShippingFeeUseCase,
    private readonly cancelShipment: CancelShipmentUseCase,
    private readonly createOrUpdateShipment: CreateOrUpdateShipmentUseCase,
    private readonly printShipmentLabel: PrintShipmentLabelUseCase,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
  ) { }

  @Post()
  async createOrUpdate(@CurrentUserId() userId: string, @Body() dto: CreateOrUpdateShipmentDto) {
    return this.createOrUpdateShipment.execute(userId, dto);
  }
 

  @Get("order/:orderId")
  async findAll(@Param("orderId") orderId: string) {
    return this.shipmentRepository.findByOrderId(orderId);
  }

  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.shipmentRepository.findById(id);
  }

  @Post("calculate-fee")
  async calculateFee(@Body() dto: CalculateShippingFeeDto) {
    return this.calculateShippingFee.execute(dto);
  }

  @Post("calculate-multiple-fee")
  async calculateMultipleFee(@Body() dto: CalculateMultipleShippingFeeDto) {
    return this.calculateMultipleShippingFee.execute(dto);
  }

  @Post("cancel")
  async cancel(@CurrentUserId() userId: string, @Body() dto: CancelShipmentDto) {
    return this.cancelShipment.execute(userId, dto);
  }

  @Post("print-label")
  async printLabel(@Body() dto: PrintShipmentLabelDto) {
    return this.printShipmentLabel.execute(dto);
  }
}

