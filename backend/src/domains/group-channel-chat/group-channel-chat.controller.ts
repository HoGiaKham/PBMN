import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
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
   * @body channelIds?: number[] — danh sách ID channel để gán ngay khi tạo (optional)
   */
  @Post()
  async createGroup(
    @CurrentUserId() userId: number,
    @Body("name") name: string,
    @Body("channelIds") channelIds?: number[],
  ) {
    return this.groupChannelChatService.createGroup(userId, name, channelIds);
  }

  /**
   * ✅ Lấy toàn bộ danh sách group của user hiện tại
   * @route GET /group-channel-chat/channels
   */
  @Get()
  async getGroups(@CurrentUserId() userId: number) {
    return this.groupChannelChatService.getGroups(userId);
  }

  /**
   * ✅ Lấy chi tiết 1 group theo ID (phải thuộc user hiện tại)
   * @route GET /group-channel-chat/channels/:id
   */
  @Get(":id")
  async getGroupDetail(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.groupChannelChatService.getGroupDetail(userId, id);
  }

  /**
   * ✅ Thêm nhiều channel vào 1 group (có kiểm tra quyền & tránh trùng)
   * @route POST /group-channel-chat/channels/:groupId/add-channels
   * @body channelIds: number[] — danh sách channel cần thêm
   */
  @Post(":groupId/add-channels")
  async addChannelsToGroup(
    @CurrentUserId() userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Body("channelIds") channelIds: number[],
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
   * @body channelIds: number[] — danh sách channel cần xoá
   */
  @Delete(":groupId/remove-channels")
  async removeChannelsFromGroup(
    @CurrentUserId() userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Body("channelIds") channelIds: number[],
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
    @CurrentUserId() userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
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
    @CurrentUserId() userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
  ) {
    return this.groupChannelChatService.deleteGroup(userId, groupId);
  }
}
