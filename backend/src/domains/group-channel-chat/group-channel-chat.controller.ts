import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Delete,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { GroupChannelChatService } from './group-channel-chat.service';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';

@UseGuards(JwtAuthGuard)
@Controller('group-channel-chat/channels')
export class GroupChannelChatController {
  constructor(private readonly groupChannelChatService: GroupChannelChatService) { }

  /**
   * ✅ Tạo group mới
   */
  @Post()
  async createGroup(
    @CurrentUserId() userId: number,
    @Body('name') name: string,
    @Body('description') description?: string,
    @Body('channelIds') channelIds?: number[],
  ) {
    return this.groupChannelChatService.createGroup(
      userId,
      name,
      description,
      channelIds,
    );
  }

  /**
   * ✅ Lấy danh sách tất cả group của user hiện tại
   */
  @Get()
  async getGroups(@CurrentUserId() userId: number) {
    return this.groupChannelChatService.getGroups(userId);
  }

  /**
   * ✅ Lấy chi tiết 1 group (thuộc user hiện tại)
   */
  @Get(':id')
  async getGroupDetail(
    @CurrentUserId() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.groupChannelChatService.getGroupDetail(userId, id);
  }

  /**
   * ✅ Thêm 1 channel vào group (có kiểm tra user)
   */
  @Post(':groupId/add-channel/:channelId')
  async addChannelToGroup(
    @CurrentUserId() userId: number,
    @Param('groupId', ParseIntPipe) groupId: number,
    @Param('channelId', ParseIntPipe) channelId: number,
  ) {
    return this.groupChannelChatService.addChannelToGroup(userId, groupId, channelId);
  }


  /**
   * ✅ Xóa 1 channel khỏi group (có kiểm tra user)
   */
  @Delete(':groupId/remove-channel/:channelId')
  async removeChannelFromGroup(
    @CurrentUserId() userId: number,
    @Param('groupId', ParseIntPipe) groupId: number,
    @Param('channelId', ParseIntPipe) channelId: number,
  ) {
    return this.groupChannelChatService.removeChannelFromGroup(userId, groupId, channelId);
  }

  /**
   * ✅ Xóa toàn bộ channel trong group (có kiểm tra user)
   */
  @Delete(':groupId/clear-channels')
  async clearChannelsInGroup(
    @CurrentUserId() userId: number,
    @Param('groupId', ParseIntPipe) groupId: number,
  ) {
    return this.groupChannelChatService.clearChannelsInGroup(userId, groupId);
  }

  /**
   * ✅ Xóa toàn bộ group (có kiểm tra user)
   */
  @Delete(':groupId')
  async deleteGroup(
    @CurrentUserId() userId: number,
    @Param('groupId', ParseIntPipe) groupId: number,
  ) {
    return this.groupChannelChatService.deleteGroup(userId, groupId);
  }
}
