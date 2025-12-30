import {
  Injectable,
  NotFoundException,
  ConflictException,
  Inject,
} from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupMemberRepository } from "../../domain/repositories/user-group-member.repository.interface";
import { IUserGroupLogRepository } from "../../domain/repositories/user-group-log.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupMemberRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { AddMemberDto } from "../dto/add-member.dto";
import { UserGroupMemberEntity } from "../../domain/entities/user-group-member.entity";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { CacheService } from "src/infrastructure/cache/cache.service";

@Injectable()
export class AddMemberToGroupUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupMemberRepositoryToken)
    private readonly memberRepository: IUserGroupMemberRepository,
    @Inject(UserGroupLogRepositoryToken)
    private readonly logRepository: IUserGroupLogRepository,
    private readonly cacheService: CacheService,
  ) {}

  async execute(
    groupId: string,
    dto: AddMemberDto,
    userId: string,
  ): Promise<UserGroupMemberEntity> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    // Kiểm tra user đã có trong group chưa
    const existingMember = await this.memberRepository.findByGroupIdAndUserId(
      groupId,
      dto.userId,
    );
    if (existingMember) {
      throw new ConflictException("User đã có trong group này");
    }

    const member = await this.memberRepository.create({
      groupId,
      userId: dto.userId,
      role: dto.role || UserGroupRole.MEMBER,
      addedBy: userId,
    });

    // Ghi log thêm member
    await this.logRepository.create({
      groupId,
      action: UserGroupLogAction.MEMBER_ADDED,
      userId,
      description: `Thêm user vào group`,
      metadata: { memberId: member.id, userId: dto.userId, role: member.role },
    });

    // Xóa cache của user được thêm vào group
    await this.cacheService.deleteKeysByTag(`user_${dto.userId}`);

    return member;
  }
}
