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

@Injectable()
export class CreateTelesalesTaskUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
    private readonly determineInitialStatus: DetermineInitialStatusUseCase,
    private readonly findNextUserForRoundRobin: FindNextUserForRoundRobinUseCase,
    private readonly findUserOwnerChannel: FindUserOwnerChannelUseCase,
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

      // Validate flowId nếu có
      let flow: TelesalesFlowAssignmentEntity | null = null;
      let finalAssignedUserId: string | null = dto.assignedUserId || null;
      let finalGroupUserId: string | null = dto.groupUserId || null;
      let statusId: string | undefined = dto.statusId;
      let finalAdsUserId: string | undefined = dto.adsUserId;

      if (dto.flowId) {
        flow = await flowRepo.findOne({
          where: { id: dto.flowId, isActive: true },
          relations: ["groups", "groups.group"],
        });

        if (!flow) {
          throw new NotFoundException(
            `Flow với id ${dto.flowId} không tồn tại hoặc không active`,
          );
        }

        // Nếu không có assignedUserId, sử dụng resolveUserPool để tự động assign
        if (!finalAssignedUserId) {
          const userPool = await this.resolveUserPool.execute({
            flowId: dto.flowId,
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
          if (finalGroupUserId) {
            const flowGroup = await flowGroupRepo.findOne({
              where: { flowId: dto.flowId, groupId: finalGroupUserId },
            });

            if (!flowGroup) {
              throw new BadRequestException(
                `Group ${finalGroupUserId} không thuộc flow ${dto.flowId}`,
              );
            }

            // Validate user có thuộc group này không
            const userMembership = await groupMemberRepo.findOne({
              where: { userId: finalAssignedUserId, groupId: finalGroupUserId },
            });

            if (!userMembership) {
              throw new BadRequestException(
                `User ${finalAssignedUserId} không thuộc group ${finalGroupUserId}`,
              );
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

      // Tìm ads user từ channelId nếu có channelId và chưa có adsUserId
      // Có thể tìm ngay cả khi không có flowId
      if (!finalAdsUserId) {
        if (dto.channelId) {
          const adsUser = await this.findUserOwnerChannel.execute(dto.channelId);
          finalAdsUserId = adsUser?.id;
        } else if ((
          dto.sourceType === TelesalesTaskSourceType.HOTLINE
          || dto.sourceType === TelesalesTaskSourceType.LADI_PAGE
        ) && dto.metadata?.sourceId
        ) {
          const adsUser = await flowDataRepo.findOne({
            select: ["userId"],
            where: {
              id: dto.metadata?.sourceId,
            },
          });
          finalAdsUserId = adsUser?.userId;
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

      // Loại bỏ field 'note' khỏi dto vì nó không phải field của entity
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { note: _note, ...taskData } = dto;

      const task = await taskRepo.save(
        taskRepo.create({
          ...taskData,
          assignedUserId: finalAssignedUserId,
          groupUserId: finalGroupUserId || undefined,
          statusId,
          adsUserId: finalAdsUserId || undefined,
          isPendingInteraction: true,
          isComplete: false,
          notes,
          phones: phonesArray.length > 0 ? phonesArray : undefined,
          updatedBy: userId,
          sourceType: dto.sourceType,
          metadata: {
            ...dto.metadata,
            channelId: dto.channelId || dto.metadata?.channelId || "",
            providerId: dto.providerId || dto.metadata?.providerId || "",
            providerName: dto.providerName || dto.metadata?.providerName || "",
            sourceId: dto.metadata?.sourceId || "",
            sourceType: dto.sourceType || dto.metadata?.sourceType || "",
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
