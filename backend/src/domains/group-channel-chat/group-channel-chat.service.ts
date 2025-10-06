import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Channel } from 'src/domains/channels/entities/channel.entity';
import { GroupChannelChat } from './entities/group-channel-chat.entity';

@Injectable()
export class GroupChannelChatService {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,

    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  /**
   * ✅ Tạo group, có thể truyền sẵn danh sách channel IDs nếu muốn
   */
  async createGroup(
    userId: number,
    name: string,
    description?: string,
    channelIds?: number[],
  ): Promise<GroupChannelChat> {
    let channels: Channel[] = [];
    if (channelIds?.length) {
      channels = await this.channelRepo.find({ where: { id: In(channelIds) } });
    }

    const group = this.groupRepo.create({ userId, name, description, channels });
    return await this.groupRepo.save(group);
  }

  /**
   * ✅ Lấy danh sách tất cả group theo userId
   */
  async getGroups(userId: number): Promise<GroupChannelChat[]> {
    return this.groupRepo.find({
      where: { userId },
      relations: ['channels'],
    });
  }

  /**
   * ✅ Lấy chi tiết 1 group theo ID + userId
   */
  async getGroupDetail(userId: number, id: number): Promise<GroupChannelChat> {
    const group = await this.groupRepo.findOne({
      where: { id, userId },
      relations: ['channels'],
    });
    if (!group) throw new NotFoundException(`Group ${id} not found`);
    return group;
  }

  /**
   * ✅ Thêm 1 channel vào group (có kiểm tra user)
   */
  async addChannelToGroup(
    userId: number,
    groupId: number,
    channelId: number,
  ): Promise<GroupChannelChat> {
    const group = await this.getGroupDetail(userId, groupId);
    const channel = await this.channelRepo.findOne({ where: { id: channelId } });
    if (!channel) throw new NotFoundException(`Channel ${channelId} not found`);

    const exists = group.channels.some((c) => c.id === channel.id);
    if (!exists) {
      group.channels.push(channel);
      await this.groupRepo.save(group);
    }

    return group;
  }

  /**
   * ✅ Xóa 1 channel khỏi group (có kiểm tra user)
   */
  async removeChannelFromGroup(
    userId: number,
    groupId: number,
    channelId: number,
  ): Promise<GroupChannelChat> {
    const group = await this.getGroupDetail(userId, groupId);
    group.channels = group.channels.filter((c) => c.id !== channelId);
    return await this.groupRepo.save(group);
  }

  /**
   * ✅ Xóa toàn bộ channel trong group (có kiểm tra user)
   */
  async clearChannelsInGroup(
    userId: number,
    groupId: number,
  ): Promise<GroupChannelChat> {
    const group = await this.getGroupDetail(userId, groupId);
    group.channels = [];
    return await this.groupRepo.save(group);
  }

  /**
   * ✅ Xóa toàn bộ group (có kiểm tra user)
   */
  async deleteGroup(userId: number, groupId: number) {
    const group = await this.groupRepo.findOne({
      where: { id: groupId, userId },
    });
    if (!group) throw new NotFoundException(`Group ${groupId} not found`);
    return await this.groupRepo.remove(group);
  }
}
