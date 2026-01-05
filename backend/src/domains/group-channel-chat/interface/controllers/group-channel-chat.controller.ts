import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateGroupDto } from "../../application/dto/create-group.dto";
import { UpdateGroupDto } from "../../application/dto/update-group.dto";
import { AddChannelsDto } from "../../application/dto/add-channels.dto";
import { RemoveChannelsDto } from "../../application/dto/remove-channels.dto";
import { GroupChannelChat } from "../../domain/entities/group-channel-chat.entity";
import { CreateGroupUseCase } from "../../application/use-cases/create-group.usecase";
import { GetGroupsUseCase } from "../../application/use-cases/get-groups.usecase";
import { GetGroupDetailUseCase } from "../../application/use-cases/get-group-detail.usecase";
import { AddChannelsToGroupUseCase } from "../../application/use-cases/add-channels-to-group.usecase";
import { RemoveChannelsFromGroupUseCase } from "../../application/use-cases/remove-channels-from-group.usecase";
import { UpdateGroupUseCase } from "../../application/use-cases/update-group.usecase";
import { DeleteGroupUseCase } from "../../application/use-cases/delete-group.usecase";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@UseGuards(JwtAuthGuard)
@Controller("group-channel-chat/channels")
export class GroupChannelChatController {
  constructor(
    private readonly createGroupUseCase: CreateGroupUseCase,
    private readonly getGroupsUseCase: GetGroupsUseCase,
    private readonly getGroupDetailUseCase: GetGroupDetailUseCase,
    private readonly addChannelsToGroupUseCase: AddChannelsToGroupUseCase,
    private readonly removeChannelsFromGroupUseCase: RemoveChannelsFromGroupUseCase,
    private readonly updateGroupUseCase: UpdateGroupUseCase,
    private readonly deleteGroupUseCase: DeleteGroupUseCase,
  ) {}

  /**
   * ✅ Tạo group mới (có thể kèm danh sách channel ban đầu)
   * @route POST /group-channel-chat/channels
   */
  @Post()
  async createGroup(
    @CurrentUserId() userId: string,
    @Body() dto: CreateGroupDto,
  ): Promise<GroupChannelChat> {
    return this.createGroupUseCase.execute(userId, dto);
  }

  /**
   * ✅ Lấy toàn bộ danh sách group của user hiện tại
   * @route GET /group-channel-chat/channels
   */
  @Get()
  async getGroups(
    @CurrentUserId() userId: string,
  ): Promise<GroupChannelChat[]> {
    return this.getGroupsUseCase.execute(userId);
  }

  /**
   * ✅ Lấy chi tiết 1 group theo ID (phải thuộc user hiện tại)
   * @route GET /group-channel-chat/channels/:id
   */
  @Get(":id")
  async getGroupDetail(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<GroupChannelChat> {
    return this.getGroupDetailUseCase.execute(userId, id);
  }

  /**
   * ✅ Thêm nhiều channel vào 1 group (có kiểm tra quyền & tránh trùng)
   * @route POST /group-channel-chat/channels/:groupId/add-channels
   */
  @Post(":groupId/add-channels")
  async addChannelsToGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body() dto: AddChannelsDto,
  ): Promise<GroupChannelChat> {
    return this.addChannelsToGroupUseCase.execute(userId, groupId, dto);
  }

  /**
   * ✅ Xoá nhiều channel ra khỏi group (có kiểm tra quyền)
   * @route DELETE /group-channel-chat/channels/:groupId/remove-channels
   */
  @Delete(":groupId/remove-channels")
  async removeChannelsFromGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body() dto: RemoveChannelsDto,
  ): Promise<{
    group: GroupChannelChat;
    removedIds: string[];
    notFoundIds: string[];
  }> {
    return this.removeChannelsFromGroupUseCase.execute(userId, groupId, dto);
  }

  /**
   * ✅ Cập nhật thông tin group (hiện tại chỉ hỗ trợ đổi tên)
   * @route PATCH /group-channel-chat/channels/:groupId
   */
  @Put(":groupId")
  async updateGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body() dto: UpdateGroupDto,
  ): Promise<GroupChannelChat> {
    return this.updateGroupUseCase.execute(userId, groupId, dto);
  }

  /**
   * ✅ Xoá toàn bộ group (có kiểm tra quyền)
   * @route DELETE /group-channel-chat/channels/:groupId
   */
  @Delete(":groupId")
  async deleteGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ): Promise<HttpResult> {
    return this.deleteGroupUseCase.execute(userId, groupId);
  }
}
