import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository, In } from "typeorm";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { TelesalesFlowAssignmentEntity } from "../../domain/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentUserEntity } from "../../domain/entities/telesales-flow-assignment-user.entity";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";

@Injectable()
export class UpdateFlowUserAssignmentUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepository: Repository<TelesalesFlowAssignmentEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
  ) {}

  async execute(
    flowId: string,
    targetUserId: string,
    actorId: string,
    enabled: boolean,
  ): Promise<{ flowId: string; userId: string; enabled: boolean }> {
    return this.dataSource.transaction(async (manager) => {
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const flowUserRepo = manager.getRepository(
        TelesalesFlowAssignmentUserEntity,
      );
      const groupMemberRepo = manager.getRepository(UserGroupMemberEntity);

      const flow = await flowRepo.findOne({
        where: { id: flowId },
        relations: ["groups"],
      });

      if (!flow) {
        throw new NotFoundException(
          `Không tìm thấy cấu hình luồng phân phối với id ${flowId}`,
        );
      }
      const flowGroupIds = flow.groups?.map((group) => group.groupId) ?? [];
      if (!flowGroupIds.length) {
        throw new BadRequestException(
          "Cấu hình này chưa gắn nhóm nào để quản lý người dùng",
        );
      }

      // Kiểm tra actor có phải Lead của group trong flow không
      const leadGroups = await groupMemberRepo.find({
        where: {
          userId: actorId,
          role: In([UserGroupRole.LEAD, UserGroupRole.MANAGER]),
          groupId: In(flowGroupIds),
        },
      });

      if (!leadGroups.length) {
        throw new ForbiddenException(
          "Bạn không có quyền cập nhật cấu hình người dùng cho workflow này",
        );
      }

      // Kiểm tra target user có thuộc group mà actor quản lý không
      const leadGroupIds = leadGroups.map((group) => group.groupId);
      const targetMembership = await groupMemberRepo.findOne({
        where: { userId: targetUserId, groupId: In(leadGroupIds) },
      });

      if (!targetMembership) {
        throw new ForbiddenException(
          "Người dùng không thuộc nhóm bạn quản lý trong workflow này",
        );
      }

      // Tìm hoặc tạo record
      let record = await flowUserRepo.findOne({
        where: { flowId, userId: targetUserId },
      });

      if (!record) {
        record = flowUserRepo.create({
          flowId,
          userId: targetUserId,
          isEnabled: enabled,
          canReceiveTasks: enabled,
          canManageTasks: false,
        });
      } else {
        record.isEnabled = enabled;
      }

      record.updatedBy = actorId;
      await flowUserRepo.save(record);

      // Sync lại assignedUserIds trong flow entity
      const allUsers = await flowUserRepo.find({
        where: { flowId },
        select: ["userId", "isEnabled", "canReceiveTasks"],
      });

      const activeUserIds = allUsers
        .filter((u) => u.isEnabled === true && u.canReceiveTasks === true)
        .map((u) => u.userId);

      await flowRepo.update(flowId, {
        assignedUserIds: activeUserIds,
      });

      return { flowId, userId: targetUserId, enabled };
    });
  }
}
