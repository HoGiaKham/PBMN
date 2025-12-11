import {
  Injectable,
  NotFoundException,
  Inject,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { UserGroupEntity } from "./entities/user-group.entity";
import { UserGroupMemberEntity } from "./entities/user-group-member.entity";
import { UserGroupPermissionEntity } from "./entities/user-group-permission.entity";
import { UserGroupLogEntity } from "./entities/user-group-log.entity";
import { IUserGroupRepository } from "./repositories/user-group.repository.interface";
import { IUserGroupMemberRepository } from "./repositories/user-group-member.repository.interface";
import { IUserGroupPermissionRepository } from "./repositories/user-group-permission.repository.interface";
import { IUserGroupLogRepository } from "./repositories/user-group-log.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupMemberRepositoryToken,
  UserGroupPermissionRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { CreateUserGroupDto } from "./dto/create-user-group.dto";
import { UpdateUserGroupDto } from "./dto/update-user-group.dto";
import { GetUserGroupDto } from "./dto/get-user-group.dto";
import { AddMemberDto } from "./dto/add-member.dto";
import { UpdateMemberRoleDto } from "./dto/update-member-role.dto";
import { UpdateMemberAssignmentDto } from "./dto/update-member-assignment.dto";
import { UpdatePermissionDto } from "./dto/update-permission.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";
import { UserGroupRole } from "src/shared/enums/user-group.enums";

@Injectable()
export class UserGroupsService {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupMemberRepositoryToken)
    private readonly memberRepository: IUserGroupMemberRepository,
    @Inject(UserGroupPermissionRepositoryToken)
    private readonly permissionRepository: IUserGroupPermissionRepository,
    @Inject(UserGroupLogRepositoryToken)
    private readonly logRepository: IUserGroupLogRepository,
  ) {}

  /**
   * Lấy danh sách groups với phân trang và filter
   */
  async findAll(
    dto: GetUserGroupDto,
  ): Promise<PaginatedResult<UserGroupEntity>> {
    const result = await this.groupRepository.findAll({
      type: dto.type,
      isActive: dto.isActive,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  /**
   * Xem chi tiết group
   */
  async findById(id: string): Promise<UserGroupEntity> {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${id} not found`);
    }
    return group;
  }

  /**
   * Tạo group mới
   */
  async create(
    dto: CreateUserGroupDto,
    userId: string,
  ): Promise<UserGroupEntity> {
    const group = await this.groupRepository.create({
      ...dto,
      createdBy: userId,
      isActive: dto.isActive ?? true,
    });

    // Ghi log tạo group
    await this.logRepository.create({
      groupId: group.id,
      action: UserGroupLogAction.CREATED,
      userId,
      description: `Group "${group.name}" được tạo`,
    });

    return group;
  }

  /**
   * Cập nhật group
   */
  async update(
    id: string,
    dto: UpdateUserGroupDto,
    userId: string,
  ): Promise<UserGroupEntity> {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${id} not found`);
    }

    const updatedGroup = await this.groupRepository.update(id, dto);

    // Ghi log cập nhật
    await this.logRepository.create({
      groupId: id,
      action: UserGroupLogAction.UPDATED,
      userId,
      description: "Group được cập nhật",
      metadata: { changes: dto },
    });

    return updatedGroup;
  }

  /**
   * Xóa group
   */
  async delete(id: string, userId: string): Promise<void> {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${id} not found`);
    }

    await this.groupRepository.delete(id);

    // Ghi log xóa group
    await this.logRepository.create({
      groupId: id,
      action: UserGroupLogAction.DELETED,
      userId,
      description: `Group "${group.name}" đã bị xóa`,
    });
  }

  /**
   * Thêm member vào group
   */
  async addMember(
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

    return member;
  }

  /**
   * Xóa member khỏi group
   */
  async removeMember(
    groupId: string,
    memberUserId: string,
    userId: string,
  ): Promise<void> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    const member = await this.memberRepository.findByGroupIdAndUserId(
      groupId,
      memberUserId,
    );
    if (!member) {
      throw new NotFoundException("Member không tồn tại trong group");
    }

    await this.memberRepository.delete(member.id);

    // Ghi log xóa member
    await this.logRepository.create({
      groupId,
      action: UserGroupLogAction.MEMBER_REMOVED,
      userId,
      description: `Xóa user khỏi group`,
      metadata: { memberId: member.id, userId: member.userId },
    });
  }

  /**
   * Cập nhật vai trò của member
   */
  async updateMemberRole(
    groupId: string,
    memberUserId: string,
    dto: UpdateMemberRoleDto,
    userId: string,
  ): Promise<UserGroupMemberEntity> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    const member = await this.memberRepository.findByGroupIdAndUserId(
      groupId,
      memberUserId,
    );
    if (!member) {
      throw new NotFoundException("Member không tồn tại trong group");
    }

    const oldRole = member.role;
    const updatedMember = await this.memberRepository.update(member.id, {
      role: dto.role,
    });

    // Ghi log thay đổi role
    await this.logRepository.create({
      groupId,
      action: UserGroupLogAction.PERMISSION_CHANGED,
      userId,
      description: `Thay đổi vai trò từ ${oldRole} sang ${dto.role}`,
      metadata: { memberId: member.id, oldRole, newRole: dto.role },
    });

    return updatedMember;
  }

  /**
   * Cập nhật cấu hình nhận task của member
   */
  async updateMemberAssignment(
    groupId: string,
    memberUserId: string,
    dto: UpdateMemberAssignmentDto,
    userId: string,
  ): Promise<UserGroupMemberEntity> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    const member = await this.memberRepository.findByGroupIdAndUserId(
      groupId,
      memberUserId,
    );
    if (!member) {
      throw new NotFoundException("Member không tồn tại trong group");
    }

    const updatedMember = await this.memberRepository.update(member.id, {
      isAssignable:
        dto.isAssignable !== undefined ? dto.isAssignable : member.isAssignable,
      assignableAfter:
        dto.assignableAfter !== undefined
          ? dto.assignableAfter
            ? new Date(dto.assignableAfter)
            : null
          : member.assignableAfter,
      assignableUntil:
        dto.assignableUntil !== undefined
          ? dto.assignableUntil
            ? new Date(dto.assignableUntil)
            : null
          : member.assignableUntil,
      assignmentNote:
        dto.assignmentNote !== undefined
          ? (dto.assignmentNote ?? null)
          : member.assignmentNote,
    });

    await this.logRepository.create({
      groupId,
      action: UserGroupLogAction.MEMBER_UPDATED,
      userId,
      description: "Cập nhật cấu hình nhận task của thành viên",
      metadata: {
        memberId: member.id,
        userId: member.userId,
        changes: dto,
      },
    });

    return updatedMember;
  }

  /**
   * Lấy danh sách members của group
   */
  async getMembers(groupId: string): Promise<UserGroupMemberEntity[]> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    return this.memberRepository.findByGroupId(groupId);
  }

  /**
   * Cập nhật permission của user trong group
   */
  async updatePermission(
    groupId: string,
    userId: string,
    dto: UpdatePermissionDto,
    grantedBy: string,
  ): Promise<UserGroupPermissionEntity> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    // Kiểm tra user có trong group không
    const member = await this.memberRepository.findByGroupIdAndUserId(
      groupId,
      userId,
    );
    if (!member) {
      throw new BadRequestException("User không có trong group");
    }

    // Tìm hoặc tạo permission
    let permission = await this.permissionRepository.findByGroupIdAndUserId(
      groupId,
      userId,
    );

    if (permission) {
      permission = await this.permissionRepository.update(permission.id, {
        permissions: dto.permissions,
        grantedBy,
      });
    } else {
      permission = await this.permissionRepository.create({
        groupId,
        userId,
        permissions: dto.permissions,
        grantedBy,
      });
    }

    // Ghi log thay đổi permission
    await this.logRepository.create({
      groupId,
      action: UserGroupLogAction.PERMISSION_CHANGED,
      userId: grantedBy,
      description: `Thay đổi quyền của user trong group`,
      metadata: { userId, permissions: dto.permissions },
    });

    return permission;
  }

  /**
   * Lấy permission của user trong group
   */
  async getPermission(
    groupId: string,
    userId: string,
  ): Promise<UserGroupPermissionEntity | null> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    return this.permissionRepository.findByGroupIdAndUserId(groupId, userId);
  }

  /**
   * Lấy danh sách permissions của group
   */
  async getGroupPermissions(
    groupId: string,
  ): Promise<UserGroupPermissionEntity[]> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    return this.permissionRepository.findByGroupId(groupId);
  }

  /**
   * Lấy logs của group
   */
  async getLogs(groupId: string): Promise<UserGroupLogEntity[]> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    return this.logRepository.findByGroupId(groupId);
  }
}
