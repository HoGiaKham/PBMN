import { Inject, Injectable } from "@nestjs/common";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";
import { FindNextUserForRoundRobinUseCase } from "./find-next-user-for-round-robin.usecase";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";

interface CreateFollowUpTaskParams {
	sourceTask: TelesalesTaskEntity;
	targetStatusId: string;
	initiatedBy?: string;
}

@Injectable()
export class CreateFollowUpTelesalesTaskUseCase {
	constructor(
		@Inject(TelesalesTaskRepositoryToken)
		private readonly taskRepository: ITelesalesTaskRepository,
		private readonly resolveUserPool: ResolveUserPoolUseCase,
		private readonly findNextUserForRoundRobin: FindNextUserForRoundRobinUseCase,
		private readonly notificationService: NotificationService,
	) { }

	async execute({
		sourceTask,
		targetStatusId,
	}: CreateFollowUpTaskParams): Promise<TelesalesTaskEntity> {
		const userPool = sourceTask.flowId
			? await this.resolveUserPool.execute({
				flowId: sourceTask.flowId,
				isExistingCustomer: Boolean(sourceTask.customerId),
				existingGroupUserId: sourceTask.groupUserId ?? undefined,
			})
			: null;

		let assignedUserId: string | null = null;
		const groupUserId: string | null = sourceTask.groupUserId ?? null;

		if (userPool?.targetUserIds && userPool.roundRobinKey) {
			const nextUser = await this.findNextUserForRoundRobin.execute({
				key: userPool.roundRobinKey,
				userIds: userPool.targetUserIds,
				isActive: true,
			});

			if (nextUser) {
				assignedUserId = nextUser.id;
				// Nếu round robin dùng existingGroupUserId, giữ nguyên group để đảm bảo phân quyền
			}
		}

		const metadataClone = sourceTask.metadata
			? JSON.parse(JSON.stringify(sourceTask.metadata))
			: null;


		const newTask = await this.taskRepository.create({
			phone: sourceTask.phone,
			phones: sourceTask.phones ? JSON.parse(JSON.stringify(sourceTask.phones)) : undefined,
			customerName: sourceTask.customerName,
			customerId: sourceTask.customerId ?? undefined,
			assignedUserId,
			groupUserId: groupUserId,
			flowId: sourceTask.flowId,
			statusId: targetStatusId,
			actionId: null,
			isPendingInteraction: true,
			isComplete: false,
			isOldCustomer: sourceTask.isOldCustomer,
			sourceType: sourceTask.sourceType,
			metadata: metadataClone,
			adsUserId: sourceTask.adsUserId ?? undefined,
			schedulerMetadata: [],
			orderId: null,
		});

		if (assignedUserId) {
			try {
				await this.notificationService.notifyUser(assignedUserId, {
					type: NotificationType.INFO,
					status: NotificationStatus.DEFAULT,
					title: "Tác nghiệp telesale",
					content: `Bạn vừa nhận được liên hệ mới (follow-up): ${sourceTask.phone}${sourceTask.customerName ? ` - ${sourceTask.customerName}` : ""
						}`,
					meta: {
						taskId: newTask.id,
						phone: sourceTask.phone,
						customerName: sourceTask.customerName,
						status: newTask.status?.label || "Chưa có trạng thái",
						createdAt: newTask.createdAt,
					},
				});
			} catch (error: any) {
				console.error(
					`Failed to send notification to user ${assignedUserId}: ${error.message}`,
				);
			}
		}

		return newTask;
	}
}

