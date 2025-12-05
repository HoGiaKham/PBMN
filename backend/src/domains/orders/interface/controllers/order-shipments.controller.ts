import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators";
import { CreateShipmentDto } from "../../application/dto/create-shipment.dto";
import { UpdateShipmentDto } from "../../application/dto/update-shipment.dto";
import { CalculateShippingFeeDto } from "../../application/dto/calculate-shipping-fee.dto";
import { CalculateMultipleShippingFeeDto } from "../../application/dto/calculate-multiple-shipping-fee.dto";
import { CancelShipmentDto } from "../../application/dto/cancel-shipment.dto";
import { CreateShipmentUseCase } from "../../application/use-cases/create-shipment.usecase";
import { UpdateShipmentUseCase } from "../../application/use-cases/update-shipment.usecase";
import { CalculateShippingFeeUseCase } from "../../application/use-cases/calculate-shipping-fee.usecase";
import { CalculateMultipleShippingFeeUseCase } from "../../application/use-cases/calculate-multiple-shipping-fee.usecase";
import { CancelShipmentUseCase } from "../../application/use-cases/cancel-shipment.usecase";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { Inject } from "@nestjs/common";

@Controller("orders/shipments")
@UseGuards(JwtAuthGuard)
export class OrderShipmentsController {
  constructor(
    private readonly createShipment: CreateShipmentUseCase,
    private readonly updateShipment: UpdateShipmentUseCase,
    private readonly calculateShippingFee: CalculateShippingFeeUseCase,
    private readonly calculateMultipleShippingFee: CalculateMultipleShippingFeeUseCase,
    private readonly cancelShipment: CancelShipmentUseCase,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
  ) { }

  @Post()
  async create(@CurrentUserId() userId: string, @Body() dto: CreateShipmentDto) {
    return this.createShipment.execute(userId, dto);
  }

  @Put()
  async update(@CurrentUserId() userId: string, @Body() dto: UpdateShipmentDto) {
    return this.updateShipment.execute(userId, dto);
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
}

