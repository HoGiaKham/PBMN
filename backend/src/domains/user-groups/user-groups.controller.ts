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
import { UserGroupsService } from "./user-groups.service";
import { CreateUserGroupDto } from "./dto/create-user-group.dto";
import { UpdateUserGroupDto } from "./dto/update-user-group.dto";
import { GetUserGroupDto } from "./dto/get-user-group.dto";
import { AddMemberDto } from "./dto/add-member.dto";
import { UpdateMemberRoleDto } from "./dto/update-member-role.dto";
import { UpdateMemberAssignmentDto } from "./dto/update-member-assignment.dto";
import { UpdatePermissionDto } from "./dto/update-permission.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { UserGroupEntity } from "./entities/user-group.entity";
import { UserGroupMemberEntity } from "./entities/user-group-member.entity";
import { UserGroupPermissionEntity } from "./entities/user-group-permission.entity";
import { UserGroupLogEntity } from "./entities/user-group-log.entity";

@Controller("user-groups")
@UseGuards(JwtAuthGuard)
export class UserGroupsController {
  constructor(private readonly userGroupsService: UserGroupsService) {}

  /**
   * Lấy danh sách groups với phân trang và filter
   * GET /user-groups?type=sale&isActive=true&search=...&page=1&limit=20
   */
  @Get()
  async findAll(
    @Query() dto: GetUserGroupDto,
  ): Promise<PaginatedResult<UserGroupEntity>> {
    return this.userGroupsService.findAll(dto);
  }

  /**
   * Xem chi tiết group
   * GET /user-groups/:id
   */
  @Get(":id")
  async findById(@Param("id") id: string): Promise<UserGroupEntity> {
    return this.userGroupsService.findById(id);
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
    return this.userGroupsService.create(dto, userId);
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
    return this.userGroupsService.update(id, dto, userId);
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
    await this.userGroupsService.delete(id, userId);
    return { success: true };
  }

  /**
   * Lấy danh sách members của group
   * GET /user-groups/:id/members
   */
  @Get(":id/members")
  async getMembers(@Param("id") id: string): Promise<UserGroupMemberEntity[]> {
    return this.userGroupsService.getMembers(id);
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
    return this.userGroupsService.addMember(id, dto, userId);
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
    await this.userGroupsService.removeMember(id, memberUserId, userId);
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
    return this.userGroupsService.updateMemberRole(
      id,
      memberUserId,
      dto,
      userId,
    );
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
    return this.userGroupsService.updateMemberAssignment(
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
    return this.userGroupsService.getPermission(id, userId);
  }

  /**
   * Lấy danh sách permissions của group
   * GET /user-groups/:id/permissions
   */
  @Get(":id/permissions")
  async getGroupPermissions(
    @Param("id") id: string,
  ): Promise<UserGroupPermissionEntity[]> {
    return this.userGroupsService.getGroupPermissions(id);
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
    return this.userGroupsService.updatePermission(id, userId, dto, grantedBy);
  }

  /**
   * Lấy logs của group
   * GET /user-groups/:id/logs
   */
  @Get(":id/logs")
  async getLogs(@Param("id") id: string): Promise<UserGroupLogEntity[]> {
    return this.userGroupsService.getLogs(id);
  }
}
