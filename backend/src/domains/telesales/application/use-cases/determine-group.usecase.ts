import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { Repository } from "typeorm";
import { DetermineGroupDto, DetermineGroupResult } from "../dto/determine-group.dto";
import { TelesalesFlowAssignmentGroupEntity } from "src/domains/telesale-flow/domain/entities/telesales-flow-assignment-group.entity";

@Injectable()
export class DetermineGroupUseCase {
  constructor(
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
  ) { }

  /**
   * Execute use case: Tìm group của một user từ các groups trong flow
   * Nếu có flowId, chỉ tìm trong các groups thuộc flow đó
   */
  async execute(
    dto: DetermineGroupDto,
  ): Promise<DetermineGroupResult> {
    const { userId, groupIds, flowId } = dto;

    if (groupIds.length === 0) {
      return { groupId: null };
    }

    // Query đơn giản: JOIN từ groupMember sang flowGroup (nếu có flowId) hoặc chỉ tìm trong groupIds
    const queryBuilder = this.groupMemberRepository
      .createQueryBuilder("ugm")
      .select("ugm.groupId", "groupId")
      .where("ugm.userId = :userId", { userId })
      .andWhere("ugm.groupId IN (:...groupIds)", { groupIds })
      .limit(1);

    // Nếu có flowId, JOIN với flowGroup để filter chỉ lấy groups thuộc flow đó
    if (flowId) {
      queryBuilder
        .innerJoin(
          TelesalesFlowAssignmentGroupEntity,
          "fg",
          "fg.groupId = ugm.groupId AND fg.flowId = :flowId",
          { flowId },
        );
    }

    const result = await queryBuilder.getRawOne<{ groupId: string } | undefined>();

    return {
      groupId: result?.groupId || null,
    };
  }
}

