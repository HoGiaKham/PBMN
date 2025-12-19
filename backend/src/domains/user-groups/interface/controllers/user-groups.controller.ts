import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateUserGroupDto } from "../../application/dto/create-user-group.dto";
import { UpdateUserGroupDto } from "../../application/dto/update-user-group.dto";
import { GetUserGroupDto } from "../../application/dto/get-user-group.dto";
import { AddMemberDto } from "../../application/dto/add-member.dto";
import { UpdateMemberRoleDto } from "../../application/dto/update-member-role.dto";
import { UpdateMemberAssignmentDto } from "../../application/dto/update-member-assignment.dto";
import { UpdatePermissionDto } from "../../application/dto/update-permission.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { UserGroupEntity } from "../../domain/entities/user-group.entity";
import { UserGroupMemberEntity } from "../../domain/entities/user-group-member.entity";
import { UserGroupPermissionEntity } from "../../domain/entities/user-group-permission.entity";
import { UserGroupLogEntity } from "../../domain/entities/user-group-log.entity";
import { FindUserGroupsUseCase } from "../../application/use-cases/find-user-groups.usecase";
import { FindUserGroupByIdUseCase } from "../../application/use-cases/find-user-group-by-id.usecase";
import { CreateUserGroupUseCase } from "../../application/use-cases/create-user-group.usecase";
import { UpdateUserGroupUseCase } from "../../application/use-cases/update-user-group.usecase";
import { DeleteUserGroupUseCase } from "../../application/use-cases/delete-user-group.usecase";
import { AddMemberToGroupUseCase } from "../../application/use-cases/add-member-to-group.usecase";
import { RemoveMemberFromGroupUseCase } from "../../application/use-cases/remove-member-from-group.usecase";
import { UpdateMemberRoleUseCase } from "../../application/use-cases/update-member-role.usecase";
import { UpdateMemberAssignmentUseCase } from "../../application/use-cases/update-member-assignment.usecase";
import { GetGroupMembersUseCase } from "../../application/use-cases/get-group-members.usecase";
import { UpdateUserGroupPermissionUseCase } from "../../application/use-cases/update-user-group-permission.usecase";
import { GetUserGroupPermissionUseCase } from "../../application/use-cases/get-user-group-permission.usecase";
import { GetGroupPermissionsUseCase } from "../../application/use-cases/get-group-permissions.usecase";
import { GetGroupLogsUseCase } from "../../application/use-cases/get-group-logs.usecase";

@Controller("user-groups")
@UseGuards(JwtAuthGuard)
export class UserGroupsController {
  constructor(
    private readonly findUserGroupsUseCase: FindUserGroupsUseCase,
    private readonly findUserGroupByIdUseCase: FindUserGroupByIdUseCase,
    private readonly createUserGroupUseCase: CreateUserGroupUseCase,
    private readonly updateUserGroupUseCase: UpdateUserGroupUseCase,
    private readonly deleteUserGroupUseCase: DeleteUserGroupUseCase,
    private readonly addMemberToGroupUseCase: AddMemberToGroupUseCase,
    private readonly removeMemberFromGroupUseCase: RemoveMemberFromGroupUseCase,
    private readonly updateMemberRoleUseCase: UpdateMemberRoleUseCase,
    private readonly updateMemberAssignmentUseCase: UpdateMemberAssignmentUseCase,
    private readonly getGroupMembersUseCase: GetGroupMembersUseCase,
    private readonly updateUserGroupPermissionUseCase: UpdateUserGroupPermissionUseCase,
    private readonly getUserGroupPermissionUseCase: GetUserGroupPermissionUseCase,
    private readonly getGroupPermissionsUseCase: GetGroupPermissionsUseCase,
    private readonly getGroupLogsUseCase: GetGroupLogsUseCase,
  ) {}

  /**
   * Lấy danh sách groups với phân trang và filter
   * GET /user-groups?type=sale&isActive=true&search=...&page=1&limit=20
   */
  @Get()
  async findAll(
    @Query() dto: GetUserGroupDto,
  ): Promise<PaginatedResult<UserGroupEntity>> {
    return this.findUserGroupsUseCase.execute(dto);
  }

  /**
   * Xem chi tiết group
   * GET /user-groups/:id
   */
  @Get(":id")
  async findById(@Param("id") id: string): Promise<UserGroupEntity> {
    return this.findUserGroupByIdUseCase.execute(id);
  }

  /**
   * Tạo group mới
   * POST /user-groups
   */
  @Post()
  async create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateUserGroupDto,
  ): Promise<UserGroupEntity> {
    return this.createUserGroupUseCase.execute(dto, userId);
  }

  /**
   * Cập nhật group
   * PUT /user-groups/:id
   */
  @Put(":id")
  async update(
    @Param("id") id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateUserGroupDto,
  ): Promise<UserGroupEntity> {
    return this.updateUserGroupUseCase.execute(id, dto, userId);
  }

  /**
   * Xóa group
   * DELETE /user-groups/:id
   */
  @Delete(":id")
  async delete(
    @Param("id") id: string,
    @CurrentUserId() userId: string,
  ): Promise<{ success: boolean }> {
    await this.deleteUserGroupUseCase.execute(id, userId);
    return { success: true };
  }

  /**
   * Lấy danh sách members của group
   * GET /user-groups/:id/members
   */
  @Get(":id/members")
  async getMembers(@Param("id") id: string): Promise<UserGroupMemberEntity[]> {
    return this.getGroupMembersUseCase.execute(id);
  }

  /**
   * Thêm member vào group
   * POST /user-groups/:id/members
   */
  @Post(":id/members")
  async addMember(
    @Param("id") id: string,
    @CurrentUserId() userId: string,
    @Body() dto: AddMemberDto,
  ): Promise<UserGroupMemberEntity> {
    return this.addMemberToGroupUseCase.execute(id, dto, userId);
  }

  /**
   * Xóa member khỏi group
   * DELETE /user-groups/:id/members/:memberUserId
   */
  @Delete(":id/members/:memberUserId")
  async removeMember(
    @Param("id") id: string,
    @Param("memberUserId") memberUserId: string,
    @CurrentUserId() userId: string,
  ): Promise<{ success: boolean }> {
    await this.removeMemberFromGroupUseCase.execute(id, memberUserId, userId);
    return { success: true };
  }

  /**
   * Cập nhật vai trò của member
   * PUT /user-groups/:id/members/:memberUserId/role
   */
  @Put(":id/members/:memberUserId/role")
  async updateMemberRole(
    @Param("id") id: string,
    @Param("memberUserId") memberUserId: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateMemberRoleDto,
  ): Promise<UserGroupMemberEntity> {
    return this.updateMemberRoleUseCase.execute(id, memberUserId, dto, userId);
  }

  /**
   * Cập nhật cấu hình nhận task của member
   * PUT /user-groups/:id/members/:memberUserId/assignment
   */
  @Put(":id/members/:memberUserId/assignment")
  async updateMemberAssignment(
    @Param("id") id: string,
    @Param("memberUserId") memberUserId: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateMemberAssignmentDto,
  ): Promise<UserGroupMemberEntity> {
    return this.updateMemberAssignmentUseCase.execute(
      id,
      memberUserId,
      dto,
      userId,
    );
  }

  /**
   * Lấy permission của user trong group
   * GET /user-groups/:id/permissions/:userId
   */
  @Get(":id/permissions/:userId")
  async getPermission(
    @Param("id") id: string,
    @Param("userId") userId: string,
  ): Promise<UserGroupPermissionEntity | null> {
    return this.getUserGroupPermissionUseCase.execute(id, userId);
  }

  /**
   * Lấy danh sách permissions của group
   * GET /user-groups/:id/permissions
   */
  @Get(":id/permissions")
  async getGroupPermissions(
    @Param("id") id: string,
  ): Promise<UserGroupPermissionEntity[]> {
    return this.getGroupPermissionsUseCase.execute(id);
  }

  /**
   * Cập nhật permission của user trong group
   * PUT /user-groups/:id/permissions/:userId
   */
  @Put(":id/permissions/:userId")
  async updatePermission(
    @Param("id") id: string,
    @Param("userId") userId: string,
    @CurrentUserId() grantedBy: string,
    @Body() dto: UpdatePermissionDto,
  ): Promise<UserGroupPermissionEntity> {
    return this.updateUserGroupPermissionUseCase.execute(
      id,
      userId,
      dto,
      grantedBy,
    );
  }

  /**
   * Lấy logs của group
   * GET /user-groups/:id/logs
   */
  @Get(":id/logs")
  async getLogs(@Param("id") id: string): Promise<UserGroupLogEntity[]> {
    return this.getGroupLogsUseCase.execute(id);
  }
}
