import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import {
  PhoneNumberVariants,
  buildPhoneVariantsFromList
} from "src/common/helper/handle-phone-number.helper";
import { FindUserOwnerChannelUseCase } from "src/domains/channels/application/use-cases/find-user-owner-channel.usecase";
import { FindFlowByChannelIdUseCase } from "src/domains/telesale-flow/application/use-cases/find-flow-by-channel-id.usecase";
import { TelesalesFlowDataEntity } from "src/domains/telesales-flow-data/domain/entities/telesales-flow-data.entity";
import { ApproveStatus, TelesalesActivityType, TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { DataSource, In } from "typeorm";
import { TelesalesFlowAssignmentGroupEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { UserGroupEntity } from "../../../user-groups/domain/entities/user-group.entity";
import { User } from "../../../users/domain/entities/user.entity";
import { TelesalesTaskLogEntity } from "../../domain/entities/telesales-task-log.entity";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { CreateTelesalesTaskDto } from "../dto/create-telesales-task.dto";
import { TelesalesTaskLogMessage } from "../shared/constants/telesales-task-log-messages.constants";
import { DetermineInitialStatusUseCase } from "./determine-initial-status.usecase";
import { FindNextUserForRoundRobinUseCase } from "./find-next-user-for-round-robin.usecase";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { Inject } from "@nestjs/common";

@Injectable()
export class CreateTelesalesTaskUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
    private readonly determineInitialStatus: DetermineInitialStatusUseCase,
    private readonly findNextUserForRoundRobin: FindNextUserForRoundRobinUseCase,
    private readonly findUserOwnerChannel: FindUserOwnerChannelUseCase,
    private readonly findFlowByChannelId: FindFlowByChannelIdUseCase,
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
  ) { }

  /**
   * Helper function để check xem có số phone nào trùng giữa 2 mảng phones
   * @param phones1 Mảng phones thứ nhất
   * @param phones2 Mảng phones thứ hai
   * @returns true nếu có ít nhất 1 số trùng, false nếu không có
   */
  private checkPhoneMatch(
    phones1: any[] | undefined | null,
    phones2: any[] | undefined | null,
  ): boolean {
    if (!phones1 || !phones2 || phones1.length === 0 || phones2.length === 0) {
      return false;
    }

    // So sánh từng số trong phones1 với phones2
    for (const phone1 of phones1) {
      for (const phone2 of phones2) {
        // So sánh theo thứ tự ưu tiên: national, international, raw
        if (
          (phone1.national &&
            phone2.national &&
            phone1.national === phone2.national) ||
          (phone1.international &&
            phone2.international &&
            phone1.international === phone2.international) ||
          (phone1.raw && phone2.raw && phone1.raw === phone2.raw)
        ) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Execute use case: Tạo task mới với transaction và validation flow/group
   */
  async execute(
    dto: CreateTelesalesTaskDto,
    userId: string | null,
  ): Promise<TelesalesTaskEntity> {
    return this.dataSource.transaction(async (manager) => {
      const taskRepo = manager.getRepository(TelesalesTaskEntity);
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const flowGroupRepo = manager.getRepository(TelesalesFlowAssignmentGroupEntity);
      const groupRepo = manager.getRepository(UserGroupEntity);
      const groupMemberRepo = manager.getRepository(UserGroupMemberEntity);
      const userRepo = manager.getRepository(User);
      const logRepo = manager.getRepository(TelesalesTaskLogEntity);
      const flowDataRepo = manager.getRepository(TelesalesFlowDataEntity);

      // Lấy flow từ sourceType và channelId/sourceId
      let flow: TelesalesFlowAssignmentEntity | null = null;
      let finalAssignedUserId: string | null = dto.assignedUserId || null;
      let finalGroupUserId: string | null = dto.groupUserId || null;
      let statusId: string | undefined = dto.statusId;
      let finalAdsUserId: string | undefined = dto.adsUserId;
      let finalFlowId: string | undefined = undefined;

      // Lấy flow từ channelId hoặc sourceId dựa trên sourceType
      if (dto.sourceType === TelesalesTaskSourceType.FACEBOOK_PAGE && dto.channelId) {
        // Facebook Page: lấy flow từ channelId
        flow = await this.findFlowByChannelId.execute(dto.channelId);
        if (!flow) {
          throw new NotFoundException(
            `Không tìm thấy flow active cho channelId ${dto.channelId}`,
          );
        }
        finalFlowId = flow.id;
      } else if (
        (dto.sourceType === TelesalesTaskSourceType.HOTLINE ||
          dto.sourceType === TelesalesTaskSourceType.LADI_PAGE) &&
        dto.sourceId
      ) {
        // Hotline/Ladi Page: lấy flow từ sourceId (TelesalesFlowDataEntity)
        const flowData = await flowDataRepo.findOne({
          where: {
            id: dto.sourceId,
            isActive: true,
            approveStatus: ApproveStatus.APPROVED,
          },
        });

        if (!flowData) {
          throw new NotFoundException(
            `Không tìm thấy flow data active và approved với id ${dto.sourceId}`,
          );
        }

        if (!flowData.flowId) {
          throw new BadRequestException(
            `Flow data ${dto.sourceId} chưa được gán vào flow nào`,
          );
        }

        // Load flow và validate isActive
        flow = await flowRepo.findOne({
          where: { id: flowData.flowId, isActive: true },
          relations: ["groups", "groups.group"],
        });

        if (!flow) {
          throw new NotFoundException(
            `Flow với id ${flowData.flowId} không tồn tại hoặc không active`,
          );
        }

        finalFlowId = flow.id;
      }



      // Validate flow tồn tại và active (nếu có sourceType)
      if (dto.sourceType && !flow) {
        throw new BadRequestException(
          `Không thể xác định flow từ sourceType ${dto.sourceType}. Vui lòng cung cấp channelId hoặc sourceId hợp lệ.`,
        );
      }


      // Validate customer có order delivered hay không
      let existingTask: TelesalesTaskEntity | null = null;

      // Cần check 3 thứ: trùng số 1 page, trùng số khác page, trùng số khác flow

      const metadata = {
        duplicatePhoneSameChannel: false,
        duplicatePhoneDifferentChannel: false,
        duplicatePhoneSameFlow: false,
        duplicatePhoneDifferentFlow: false,
      };

      // Chuẩn bị dữ liệu: tạo phoneArray từ dto.phone
      const phoneVariants = buildPhoneVariantsFromList([dto.phone]);
      const phoneArray: Array<{ international: string; national: string; raw: string }> = phoneVariants.map((p) => ({
        international: p.international || "",
        national: p.national || "",
        raw: p.raw || p.international || p.national || "",
      }));
      const conversationId: string | undefined = undefined; // Có thể thêm vào DTO sau nếu cần
      const channelId: string | undefined = dto.channelId;

      // Check conversation và phones đồng thời - sử dụng repository như prepare-telesales-task-data
      // Cần có flowId để tìm existing task, sẽ dùng finalFlowId nếu có
      let existingTaskConversation: TelesalesTaskEntity | null = null;
      let existingTaskPhones: TelesalesTaskEntity | null = null;

      if (finalFlowId) {
        [existingTaskConversation, existingTaskPhones] = await Promise.all([
          this.taskRepository.findByConversationId(conversationId, finalFlowId),
          this.taskRepository.findByPhones(phoneArray, finalFlowId),
        ]);
      }

      // Ưu tiên check theo conversation trước vì nó chung 1 page
      if (existingTaskConversation) {
        existingTask = existingTaskConversation;

        // Nếu có conversation, check xem có trùng số phone không
        // Conversation luôn cùng channel nên nếu có trùng số thì đánh duplicatePhoneSameChannel
        const hasPhoneMatch = this.checkPhoneMatch(
          existingTaskConversation.phones,
          phoneArray,
        );

        if (hasPhoneMatch) {
          metadata.duplicatePhoneSameChannel = true;

          // Check flow - sẽ cập nhật sau khi có userPool.flow
          if (existingTaskConversation.flowId === finalFlowId) {
            metadata.duplicatePhoneSameFlow = true;
          } else {
            metadata.duplicatePhoneDifferentFlow = true;
          }
        }
      } else if (existingTaskPhones) {
        // Nếu không có conversation, dùng existingTaskPhones
        existingTask = existingTaskPhones;
      }

      // Luôn check existingTaskPhones để set metadata (ngay cả khi có conversation)
      // Chỉ set true nếu chưa true (dùng OR để giữ giá trị true đã có)
      if (existingTaskPhones) {
        if (existingTaskPhones.metadata?.channelId === channelId) {
          metadata.duplicatePhoneSameChannel =
            metadata.duplicatePhoneSameChannel || true;
        } else {
          metadata.duplicatePhoneDifferentChannel =
            metadata.duplicatePhoneDifferentChannel || true;
        }

        if (existingTaskPhones.flowId === finalFlowId) {
          metadata.duplicatePhoneSameFlow =
            metadata.duplicatePhoneSameFlow || true;
        } else {
          metadata.duplicatePhoneDifferentFlow =
            metadata.duplicatePhoneDifferentFlow || true;
        }
      }

      const preferredAssignedUserId: string | null = existingTask?.assignedUserId || null;

      if (flow) {
        // Nếu không có assignedUserId, sử dụng resolveUserPool để tự động assign
        if (!finalAssignedUserId && finalFlowId) {
          const userPool = await this.resolveUserPool.execute({
            flowId: finalFlowId,
            isExistingCustomer: dto.isOldCustomer ?? false,
            existingGroupUserId: finalGroupUserId || null,
          });

          if (!userPool.targetUserIds || !userPool.roundRobinKey) {
            throw new BadRequestException(
              "Không có user nào trong pool để assign task. Vui lòng chọn user cụ thể.",
            );
          }

          flow = userPool.flow;

          // Ưu tiên preferredAssignedUserId nếu có và nằm trong targetUserIds
          let selectedUserId: string | null = null;
          if (
            preferredAssignedUserId &&
            userPool.targetUserIds.includes(preferredAssignedUserId)
          ) {
            selectedUserId = preferredAssignedUserId;
            finalAssignedUserId = preferredAssignedUserId;
          } else {
            // Nếu không có preferredAssignedUserId hoặc không nằm trong targetUserIds, chạy round robin
            const selectedUser = await this.findNextUserForRoundRobin.execute({
              key: userPool.roundRobinKey,
              isActive: true,
              userIds: userPool.targetUserIds,
            });

            if (!selectedUser) {
              throw new BadRequestException(
                "Không có user active nào trong pool để assign task.",
              );
            }

            selectedUserId = selectedUser.id;
            finalAssignedUserId = selectedUser.id;
          }

          // Tìm group của user được chọn
          if (
            selectedUserId &&
            userPool.eligibleGroupIds &&
            userPool.eligibleGroupIds.length > 0
          ) {
            const userMembership = await groupMemberRepo.findOne({
              where: {
                userId: selectedUserId,
                groupId: In(userPool.eligibleGroupIds),
              },
              select: ["groupId"],
            });
            if (userMembership) {
              finalGroupUserId = userMembership.groupId;
            }
          }

          // Sử dụng statusId từ initialStatusResult nếu có
          if (!statusId && userPool.initialStatusResult) {
            statusId = userPool.initialStatusResult.statusId;
          }
        } else {
          // Nếu có assignedUserId, validate như cũ
          // Validate groupUserId có thuộc flow này không
          if (finalGroupUserId && finalFlowId) {
            const flowGroup = await flowGroupRepo.findOne({
              where: { flowId: finalFlowId, groupId: finalGroupUserId },
            });

            if (!flowGroup) {
              throw new BadRequestException(
                `Group ${finalGroupUserId} không thuộc flow ${finalFlowId}`,
              );
            }

            // Validate user có thuộc group này không
            if (finalAssignedUserId) {
              const userMembership = await groupMemberRepo.findOne({
                where: { userId: finalAssignedUserId, groupId: finalGroupUserId },
              });

              if (!userMembership) {
                throw new BadRequestException(
                  `User ${finalAssignedUserId} không thuộc group ${finalGroupUserId}`,
                );
              }
            }
          }

          // Xác định statusId từ flow config nếu chưa có
          if (!statusId && flow?.initialStatusConfig) {
            const initialStatusResult =
              await this.determineInitialStatus.execute({
                flowId: flow.id,
                isExistingCustomer: dto.isOldCustomer ?? false,
              });

            if (initialStatusResult) {
              // Validate groupTypes nếu có
              if (
                initialStatusResult.groupTypes &&
                initialStatusResult.groupTypes.length > 0 &&
                finalGroupUserId
              ) {
                const group = await groupRepo.findOne({
                  where: { id: finalGroupUserId },
                });

                if (
                  !group ||
                  !initialStatusResult.groupTypes.includes(group.type)
                ) {
                  // Fallback về default nếu không match groupTypes
                  if (flow.initialStatusConfig.default) {
                    statusId = flow.initialStatusConfig.default.statusId;
                  }
                } else {
                  statusId = initialStatusResult.statusId;
                }
              } else {
                statusId = initialStatusResult.statusId;
              }
            }
          }
        }
      }

      // Tìm ads user từ channelId hoặc sourceId nếu chưa có adsUserId
      if (!finalAdsUserId) {
        if (dto.channelId) {
          // Facebook Page: lấy từ channel
          const adsUser = await this.findUserOwnerChannel.execute(dto.channelId);
          finalAdsUserId = adsUser?.id;
        } else if (
          (dto.sourceType === TelesalesTaskSourceType.HOTLINE ||
            dto.sourceType === TelesalesTaskSourceType.LADI_PAGE) &&
          dto.sourceId
        ) {
          // Hotline/Ladi Page: lấy từ flow data
          const flowData = await flowDataRepo.findOne({
            select: ["userId"],
            where: {
              id: dto.sourceId,
            },
          });
          finalAdsUserId = flowData?.userId;
        }
      }

      // PhoneNumberVariants đã là array format
      const phonesArray: PhoneNumberVariants = buildPhoneVariantsFromList([dto.phone]);


      // Lấy thông tin user để thêm vào note nếu có
      let userInfo: { fullName?: string; username?: string } | null = null;
      if (dto.note && userId) {
        const user = await userRepo.findOne({
          where: { id: userId },
          select: ["id", "fullName", "username"],
        });
        userInfo = user
          ? {
            fullName: user.fullName || undefined,
            username: user.username || undefined,
          }
          : null;
      }

      // Xử lý notes nếu có note ban đầu
      // Chỉ tạo note nếu có userId (vì createdBy bắt buộc phải có)
      const notes =
        dto.note && userId
          ? [
            {
              content: dto.note,
              createdAt: new Date().toISOString(),
              createdBy: userId,
              fullName: userInfo?.fullName,
              username: userInfo?.username,
            },
          ]
          : [];

      // Tạo task với các field được khai báo rõ ràng
      const task = await taskRepo.save(
        taskRepo.create({
          phone: dto.phone,
          phones: phonesArray.length > 0 ? phonesArray : undefined,
          customerName: dto.customerName || undefined,
          customerId: dto.customerId || undefined,
          assignedUserId: finalAssignedUserId,
          assignedByUserId: dto.assignedByUserId || undefined,
          groupUserId: finalGroupUserId || undefined,
          flowId: finalFlowId || undefined,
          adsUserId: finalAdsUserId || undefined,
          isOldCustomer: dto.isOldCustomer || undefined,
          statusId: statusId || undefined,
          sourceType: dto.sourceType || undefined,
          isPendingInteraction: true,
          isComplete: false,
          notes,
          updatedBy: userId,
          metadata: {
            channelId: dto.channelId || null,
            providerId: dto.providerId || null,
            providerName: dto.providerName || null,
            sourceId: dto.sourceId || null,
            sourceType: dto.sourceType || null,
            flowName: flow?.name || null,
            duplicatePhoneSameChannel: metadata.duplicatePhoneSameChannel,
            duplicatePhoneDifferentChannel: metadata.duplicatePhoneDifferentChannel,
            duplicatePhoneSameFlow: metadata.duplicatePhoneSameFlow,
            duplicatePhoneDifferentFlow: metadata.duplicatePhoneDifferentFlow,
          },
        }),
      );

      // Ghi log tạo task (chỉ ghi nếu có userId)
      const taskCreatedMessage = TelesalesTaskLogMessage.TASK_CREATED

      await logRepo.save(
        logRepo.create({
          taskId: task.id,
          activityType: TelesalesActivityType.ASSIGNED,
          userId,
          description: taskCreatedMessage,
          toStatusId: statusId || undefined,
        }),
      );
      return task;
    });
  }
}
