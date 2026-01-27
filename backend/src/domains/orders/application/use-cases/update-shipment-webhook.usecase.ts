import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { CreateManualVatInvoiceUseCase } from 'src/domains/accounting/application/use-cases/vat-invoices/create-manual-vat-invoice.usecase';
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";
import { getProviderName, OrderHistoryAction, OrderStatus, ShipmentHistorySource, ShipmentStatus } from "src/shared/enums/order.enums";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { DataSource, EntityManager } from "typeorm";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import {
	UpdateShipmentStatusByWebhookDto,
	UpdateShipmentStatusByWebhookResult,
} from "../dto/update-shipment-status-by-webhook.dto";
import { mapShipmentStatusToOrderStatus } from "../utils/shipment-to-order-status-mapper.utils";
import { ShipmentHistoryAction } from "../utils/history-log-messages.utils";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";

@Injectable()
export class UpdateShipmentWebhookUseCase {
	private readonly logger = new Logger(UpdateShipmentWebhookUseCase.name);

	constructor(
		@InjectDataSource()
		private readonly dataSource: DataSource,
		@Inject(OrderShipmentRepositoryToken)
		private readonly shipmentRepo: IOrderShipmentRepository,
		private readonly telesaleProducer: TelesaleProducer,
		private readonly createManualVatInvoices: CreateManualVatInvoiceUseCase,
	) { }

	async execute(
		dto: UpdateShipmentStatusByWebhookDto,
	): Promise<UpdateShipmentStatusByWebhookResult> {
		const {
			trackingNumber,
			providerStatus,
			providerName,
			mappedStatus,
			webhookTime,
		} = dto;

		const normalizedProviderStatus = providerStatus ?? null;
		const normalizedProviderName = getProviderName(providerName);

		const shipment = await this.shipmentRepo.findByTrackingNumber(trackingNumber);

		// BEGIN: Validate shipment
		if (!shipment) {
			return {
				ok: false,
				success: false,
				error: `Shipment not found for tracking number: ${trackingNumber}`,
			};
		}

		if (!shipment.orderId) {
			return {
				ok: true,
				success: true,
				skippedReason: "Shipment has no orderId (mismatch)",
			};
		}

		const effectiveWebhookTime = webhookTime || new Date();
		const shouldUpdateOrderHistory = shipment.statusChangedAt && effectiveWebhookTime < shipment.statusChangedAt;
		const shipmentHistoryRepo = this.dataSource.getRepository(OrderShipmentHistoryEntity);

		if (shouldUpdateOrderHistory) {
			await shipmentHistoryRepo.save({
				shipmentId: shipment.id,
				action: ShipmentHistoryAction.UPDATED,
				description: `[${normalizedProviderName}] Cập nhật trạng thái cho vận đơn ${shipment.trackingNumber} (bỏ qua).`,
				source: ShipmentHistorySource.WEBHOOK,
			});
			return { ok: true, success: true };
		}

		if (!mappedStatus) {
			await shipmentHistoryRepo.save(
				shipmentHistoryRepo.create({
					shipmentId: shipment.id,
					action: ShipmentHistoryAction.UPDATED,
					description: `[${normalizedProviderName}] Cập nhật trạng thái cho vận đơn ${shipment.trackingNumber} nhưng không tìm thấy trạng thái hợp lệ ${normalizedProviderStatus ?? "N/A"}. (bỏ qua)`,
					source: ShipmentHistorySource.WEBHOOK,
				}),
			);
			return { ok: true, success: true };
		}

		if (shipment.status === mappedStatus) {
			await shipmentHistoryRepo.save(
				shipmentHistoryRepo.create({
					shipmentId: shipment.id,
					action: ShipmentHistoryAction.UPDATED,
					oldStatus: shipment.status,
					newStatus: mappedStatus,
					description: `[${normalizedProviderName}] Cập nhật trạng thái cho vận đơn ${shipment.trackingNumber} nhưng trạng thái không thay đổi (${shipment.status}). (bỏ qua)`,
					source: ShipmentHistorySource.WEBHOOK,
				}),
			);
			return {
				ok: true,
				success: true,
				statusUpdated: false,
				orderStatusUpdated: false,
				message: "Status unchanged, history logged",
				shipmentId: shipment.id,
				orderId: shipment.orderId || undefined,
			};
		}
		// END: Validate shipment

		let orderUpdated = false;
		let newOrderStatus: OrderStatus | null = null;

		// Lấy order từ shipment (đã được load từ repository)
		const order = shipment.order;

		try {
			await this.dataSource.transaction(async (manager: EntityManager) => {
				const previousStatus = shipment.status;

				await manager.update(OrderShipmentEntity, shipment.id, {
					status: mappedStatus,
					statusChangedAt: effectiveWebhookTime,
					providerShippingStatus: normalizedProviderStatus,
				});

				// Cập nhật order status từ shipment status nếu shipment này là currentShipment của order
				if (order && order.currentShipmentId === shipment.id && mappedStatus !== null) {
					// Map shipment status sang order status
					const mappedOrderStatus = mapShipmentStatusToOrderStatus(mappedStatus);

					if (mappedOrderStatus) {
						// Kiểm tra statusChangedAt nếu được cung cấp (cho webhook)
						const shouldUpdateOrderStatus =
							!effectiveWebhookTime ||
							!order.statusChangedAt ||
							effectiveWebhookTime >= order.statusChangedAt;

						if (shouldUpdateOrderStatus) {
							// Update order status
							const orderUpdates: Partial<OrderEntity> = {
								orderStatus: mappedOrderStatus,
							};

							if (effectiveWebhookTime) {
								orderUpdates.statusChangedAt = effectiveWebhookTime;
							}

							await manager.update(OrderEntity, order.id, orderUpdates);
							orderUpdated = true;
							newOrderStatus = mappedOrderStatus;

							// Ghi log đơn giản cho shipment history sau khi cập nhật trạng thái
							const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);
							await orderHistoryRepo.save({
								orderId: order.id,
								action: OrderHistoryAction.UPDATED,
								description: `[${normalizedProviderName}] Cập nhật trạng thái đơn hàng #${order.orderNumber}`,
								changes: {
									status: {
										old: previousStatus,
										new: mappedStatus,
									},
								},
								source: ShipmentHistorySource.WEBHOOK,
							});

						}
					}
				}

				// Ghi log đơn giản cho shipment history sau khi cập nhật trạng thái
				const shipmentHistoryRepo = manager.getRepository(OrderShipmentHistoryEntity);
				await shipmentHistoryRepo.save({
					shipmentId: shipment.id,
					action: ShipmentHistoryAction.UPDATED,
					description: `[${normalizedProviderName}] Cập nhật trạng thái vận đơn ${shipment.trackingNumber}`,
					changes: {
						status: {
							old: previousStatus,
							new: mappedStatus,
						},
					},
					source: ShipmentHistorySource.WEBHOOK,
				});



			});
		} catch (error: any) {
			// Transaction đã tự động rollback, log error và return error result
			this.logger.error(
				`Failed to update shipment status by webhook for tracking ${trackingNumber}: ${error.message}`,
				error.stack,
			);

			return {
				ok: false,
				success: false,
				error: `Failed to update shipment status: ${error.message}`,
				shipmentId: shipment.id,
				orderId: shipment.orderId,
			};
		}

		const result: UpdateShipmentStatusByWebhookResult = {
			ok: true,
			success: true,
			statusUpdated: true,
			orderStatusUpdated: orderUpdated,
			mappedOrderStatus: newOrderStatus,
			shipmentId: shipment.id,
			orderId: shipment.orderId,
		};

		// Nếu update thành công và status là DELIVERED -> enqueue job cập nhật task theo order
		// Chỉ chạy nếu transaction thành công (result.success === true)
		if (
			result.success &&
			result.orderId &&
			mappedStatus === ShipmentStatus.DELIVERED
		) {
			try {
				await this.telesaleProducer.enqueueUpdateTaskByOrder({ orderId: result.orderId });
				await this.createManualVatInvoices.execute({ orderIds: [result.orderId] }, null);
			} catch (err: any) {
				this.logger.warn(
					`Failed to enqueue telesale update by order for ${result.orderId}: ${err.message}`,
				);
			}
		}

		return result;
	}
}

