import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { In, Repository } from "typeorm";
import { ResolvedUserPool } from "../shared/types/assignment.types";
import { FindNextUserForRoundRobinUseCase } from "./find-next-user-for-round-robin.usecase";
import { CheckAndReassignUserResult } from "../dto/check-and-reassign-user-result.dto";

@Injectable()
export class CheckAndReassignUserUseCase {
  constructor(
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    private readonly findNextUserForRoundRobin: FindNextUserForRoundRobinUseCase,
  ) {}

  /**
   * Execute use case: Kiểm tra user hiện tại và reassign nếu cần
   */
  async execute(
    currentAssignedUserId: string | null,
    currentGroupUserId: string | null,
    userPool: ResolvedUserPool,
  ): Promise<CheckAndReassignUserResult> {
    const { targetUserIds, roundRobinKey, eligibleGroupIds } = userPool;

    let assignedUserId: string | null = currentAssignedUserId;
    let groupUserId: string | null = currentGroupUserId;
    let shouldReassign = false;
    const previousUserId = currentAssignedUserId;

    // ============================================
    // VALIDATE USER POOL
    // ============================================
    // Nếu không có user pool (không có flow hoặc không có user), không thể reassign
    if (!targetUserIds || !roundRobinKey) {
      // Giữ nguyên user hiện tại nếu user đó vẫn active
      if (assignedUserId) {
        const currentUser = await this.userRepository.findById(assignedUserId);
        if (!currentUser || !currentUser.isActive) {
          // User không còn active, nhưng không có pool để reassign
          // Vẫn giữ nguyên để admin có thể reassign sau
        }
      }
      return {
        assignedUserId,
        groupUserId,
        shouldReassign: false,
        previousUserId,
      };
    }

    // ============================================
    // CHECK USER HIỆN TẠI
    // ============================================
    if (assignedUserId) {
      // Check user có active không
      const currentUser = await this.userRepository.findById(assignedUserId);
      const isUserActive = currentUser?.isActive === true;

      // Check user có trong targetUserIds không
      const isUserInPool = targetUserIds.includes(assignedUserId);

      // Check user có thuộc group hiện tại không (nếu task đã có groupUserId)
      let isUserInCurrentGroup = true;
      if (groupUserId) {
        const userMembership = await this.groupMemberRepository.findOne({
          where: {
            userId: assignedUserId,
            groupId: groupUserId,
          },
          select: ["groupId"],
        });
        isUserInCurrentGroup = !!userMembership;
      }

      // Nếu user không thỏa mãn điều kiện, cần reassign
      if (!isUserActive || !isUserInPool || !isUserInCurrentGroup) {
        shouldReassign = true;
      }
    } else {
      // assignedUserId là null, cần assign user mới
      shouldReassign = true;
    }

    // ============================================
    // REASSIGN USER NẾU CẦN
    // ============================================
    if (shouldReassign) {
      const user = await this.findNextUserForRoundRobin.execute({
        key: roundRobinKey,
        isActive: true,
        userIds: targetUserIds,
      });

      if (!user) {
        throw new Error("No active user available for reassignment");
      }

      assignedUserId = user.id;

      // Tìm group của user mới từ các groups trong flow
      if (eligibleGroupIds && eligibleGroupIds.length > 0) {
        const newUserGroup = await this.findUserGroupInFlow(
          user.id,
          eligibleGroupIds,
        );
        if (newUserGroup) {
          groupUserId = newUserGroup;
        } else {
          // Nếu không tìm thấy group, giữ nguyên group cũ (nếu có) hoặc để null
          groupUserId = currentGroupUserId;
        }
      }
    }

    return {
      assignedUserId,
      groupUserId,
      shouldReassign,
      previousUserId,
    };
  }

  /**
   * Tìm group của một user từ các groups trong flow
   */
  private async findUserGroupInFlow(
    userId: string,
    flowGroupIds: string[],
  ): Promise<string | null> {
    if (flowGroupIds.length === 0) {
      return null;
    }

    const userMembership = await this.groupMemberRepository.findOne({
      where: {
        userId,
        groupId: In(flowGroupIds),
      },
      select: ["groupId"],
    });

    return userMembership?.groupId || null;
  }
}
