import { Injectable, Inject } from "@nestjs/common";
import { ITelesalesFlowAssignmentRepository } from "../../domain/repositories/telesales-flow-assignment.repository.interface";
import { TelesalesFlowAssignmentRepositoryToken, UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesFlowAssignmentEntity } from "../../domain/entities/telesales-flow-assignment.entity";
import { FindAllFlowAssignmentsDto } from "../dto/find-all-simple-flow-assignments.dto";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";

@Injectable()
export class FindAllFlowAssignmentsWithGroupsUseCase {
  constructor(
    @Inject(TelesalesFlowAssignmentRepositoryToken)
    private readonly flowRepository: ITelesalesFlowAssignmentRepository,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) { }

  async execute(dto: FindAllFlowAssignmentsDto, userId: string): Promise<TelesalesFlowAssignmentEntity[]> {
    const hasPermission = await this.userRepository.hasPermission(userId, PERMISSIONS.ADMIN_SYSTEM);
    
    // Admin: lấy tất cả flows, tất cả groups, tất cả users trong groups
    // Non-admin: lấy flows mà user tham gia, với logic LEAD vs MEMBER cho members
    return await this.flowRepository.findAllWithGroupsAndMembers(hasPermission ? undefined : userId);
  }
}
