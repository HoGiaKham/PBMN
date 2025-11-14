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
import { GroupChannelChatService } from "./group-channel-chat.service";

@UseGuards(JwtAuthGuard)
@Controller("group-channel-chat/channels")
export class GroupChannelChatController {
  constructor(
    private readonly groupChannelChatService: GroupChannelChatService,
  ) {}

  /**
   * ✅ Tạo group mới (có thể kèm danh sách channel ban đầu)
   * @route POST /group-channel-chat/channels
   * @body name: string — tên group
   * @body channelIds?: string[] — danh sách ID channel để gán ngay khi tạo (optional)
   */
  @Post()
  async createGroup(
    @CurrentUserId() userId: string,
    @Body("name") name: string,
    @Body("channelIds") channelIds?: string[],
  ) {
    return this.groupChannelChatService.createGroup(userId, name, channelIds);
  }

  /**
   * ✅ Lấy toàn bộ danh sách group của user hiện tại
   * @route GET /group-channel-chat/channels
   */
  @Get()
  async getGroups(@CurrentUserId() userId: string) {
    return this.groupChannelChatService.getGroups(userId);
  }

  /**
   * ✅ Lấy chi tiết 1 group theo ID (phải thuộc user hiện tại)
   * @route GET /group-channel-chat/channels/:id
   */
  @Get(":id")
  async getGroupDetail(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ) {
    return this.groupChannelChatService.getGroupDetail(userId, id);
  }

  /**
   * ✅ Thêm nhiều channel vào 1 group (có kiểm tra quyền & tránh trùng)
   * @route POST /group-channel-chat/channels/:groupId/add-channels
   * @body channelIds: string[] — danh sách channel cần thêm
   */
  @Post(":groupId/add-channels")
  async addChannelsToGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body("channelIds") channelIds: string[],
  ) {
    return this.groupChannelChatService.addChannelsToGroup(
      userId,
      groupId,
      channelIds,
    );
  }

  /**
   * ✅ Xoá nhiều channel ra khỏi group (có kiểm tra quyền)
   * @route DELETE /group-channel-chat/channels/:groupId/remove-channels
   * @body channelIds: string[] — danh sách channel cần xoá
   */
  @Delete(":groupId/remove-channels")
  async removeChannelsFromGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body("channelIds") channelIds: string[],
  ) {
    return this.groupChannelChatService.removeChannelsFromGroup(
      userId,
      groupId,
      channelIds,
    );
  }

  /**
   * ✅ Cập nhật thông tin group (hiện tại chỉ hỗ trợ đổi tên)
   * @route PATCH /group-channel-chat/channels/:groupId
   * @body name: string — tên mới của group
   */
  @Put(":groupId")
  async updateGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body("name") name: string,
  ) {
    return this.groupChannelChatService.updateGroup(userId, groupId, name);
  }

  /**
   * ✅ Xoá toàn bộ group (có kiểm tra quyền)
   * @route DELETE /group-channel-chat/channels/:groupId
   */
  @Delete(":groupId")
  async deleteGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.groupChannelChatService.deleteGroup(userId, groupId);
  }
}
