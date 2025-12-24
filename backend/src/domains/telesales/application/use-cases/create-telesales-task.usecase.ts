import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import {
  PhoneNumberVariants,
  buildPhoneVariantsFromList,
  ensurePhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";
import { TelesalesActivityType, TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import {
  TelesalesTaskLogMessage,
  formatLogMessage,
} from "../shared/constants/telesales-task-log-messages.constants";
import { DataSource, In } from "typeorm";
import { TelesalesFlowAssignmentGroupEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { UserGroupEntity } from "../../../user-groups/domain/entities/user-group.entity";
import { User } from "../../../users/domain/entities/user.entity";
import { TelesalesTaskLogEntity } from "../../domain/entities/telesales-task-log.entity";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { CreateTelesalesTaskDto } from "../dto/create-telesales-task.dto";
import { DetermineInitialStatusUseCase } from "./determine-initial-status.usecase";
import { FindNextUserForRoundRobinUseCase } from "./find-next-user-for-round-robin.usecase";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";
import { FindUserOwnerChannelUseCase } from "src/domains/channels/application/use-cases/find-user-owner-channel.usecase";
import { TelesalesFlowDataEntity } from "src/domains/telesales-flow-data/domain/entities/telesales-flow-data.entity";
import { FindFlowByChannelIdUseCase } from "src/domains/telesale-flow/application/use-cases/find-flow-by-channel-id.usecase";
import { ApproveStatus } from "src/shared/enums/telesales.enums";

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
  ) { }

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
      const flowDataRepo = manager.getRepository(TelesalesFlowDataEntity);
      const flowGroupRepo = manager.getRepository(TelesalesFlowAssignmentGroupEntity);
      const groupRepo = manager.getRepository(UserGroupEntity);
      const groupMemberRepo = manager.getRepository(UserGroupMemberEntity);
      const userRepo = manager.getRepository(User);
      const logRepo = manager.getRepository(TelesalesTaskLogEntity);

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

          // Chọn user theo round robin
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

          finalAssignedUserId = selectedUser.id;

          // Tìm group của user được chọn
          if (
            userPool.eligibleGroupIds &&
            userPool.eligibleGroupIds.length > 0
          ) {
            const userMembership = await groupMemberRepo.findOne({
              where: {
                userId: selectedUser.id,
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
      let phonesArray: PhoneNumberVariants = [];

      if (dto.phones) {
        phonesArray = ensurePhoneNumberVariants(dto.phones);
      } else if (dto.phone) {
        // Tạo từ single phone
        phonesArray = buildPhoneVariantsFromList([dto.phone]);
      }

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
          },
        }),
      );

      // Ghi log tạo task (chỉ ghi nếu có userId)
      if (userId) {
        const notePreview = dto.note
          ? dto.note.substring(0, 100) + (dto.note.length > 100 ? "..." : "")
          : "";
        const taskCreatedMessage = dto.note
          ? formatLogMessage(TelesalesTaskLogMessage.TASK_CREATED_WITH_NOTE, {
            note: notePreview,
          })
          : TelesalesTaskLogMessage.TASK_CREATED;

        await logRepo.save(
          logRepo.create({
            taskId: task.id,
            activityType: TelesalesActivityType.ASSIGNED,
            userId,
            description: taskCreatedMessage,
            toStatusId: statusId || undefined,
          }),
        );

        // Nếu có note, ghi log thêm note
        if (dto.note) {
          await logRepo.save(
            logRepo.create({
              taskId: task.id,
              activityType: TelesalesActivityType.NOTE_ADDED,
              userId,
              description: formatLogMessage(
                TelesalesTaskLogMessage.NOTE_ADDED,
                {
                  note: notePreview,
                },
              ),
            }),
          );
        }
      }

      return task;
    });
  }
}
