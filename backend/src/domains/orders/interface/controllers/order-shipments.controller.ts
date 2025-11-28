import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateShipmentDto } from "../../application/dto/create-shipment.dto";
import { CreateShipmentUseCase } from "../../application/use-cases/create-shipment.usecase";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { Inject } from "@nestjs/common";

@Controller("orders/:orderId/shipments")
@UseGuards(JwtAuthGuard)
export class OrderShipmentsController {
  constructor(
    private readonly createShipment: CreateShipmentUseCase,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
  ) {}

  @Post()
  async create(
    @Param("orderId") orderId: string,
    @Body() dto: Omit<CreateShipmentDto, "orderId">,
  ) {
    return this.createShipment.execute({
      ...dto,
      orderId,
    });
  }

  @Get()
  async findAll(@Param("orderId") orderId: string) {
    return this.shipmentRepository.findByOrderId(orderId);
  }

  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.shipmentRepository.findById(id);
  }
}

