import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { GroupChannelChat } from "./entities/group-channel-chat.entity";

@Injectable()
export class GroupChannelChatService {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,

    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  /**
   * ✅ Tạo group mới (có thể kèm theo danh sách channel ban đầu)
   * @param userId ID người dùng tạo nhóm
   * @param name Tên nhóm
   * @param channelIds (optional) danh sách channel ID cần gán vào nhóm ngay khi tạo
   * @returns GroupChannelChat đã được lưu
   */
  async createGroup(
    userId: number,
    name: string,
    channelIds?: number[],
  ): Promise<GroupChannelChat> {
    let channels: Channel[] = [];

    // Nếu có channelIds → lấy danh sách channel tương ứng
    if (channelIds?.length) {
      channels = await this.channelRepo.find({
        where: { id: In(channelIds) },
      });
    }

    // Tạo entity mới
    const group = this.groupRepo.create({ userId, name, channels });

    // Lưu group vào DB
    return await this.groupRepo.save(group);
  }

  /**
   * ✅ Lấy danh sách tất cả group theo userId
   * @param userId ID của user
   * @returns danh sách group kèm theo quan hệ channels
   */
  async getGroups(userId: number): Promise<GroupChannelChat[]> {
    return this.groupRepo.find({
      where: { userId },
      relations: ["channels"],
    });
  }

  /**
   * ✅ Lấy chi tiết 1 group theo ID + userId
   * → Dùng cho các thao tác update, add/remove channel để kiểm tra quyền
   * @param userId ID user
   * @param id ID group
   * @returns GroupChannelChat hoặc throw NotFoundException nếu không tồn tại
   */
  async getGroupDetail(userId: number, id: number): Promise<GroupChannelChat> {
    const group = await this.groupRepo.findOne({
      where: { id, userId },
      relations: ["channels"],
    });
    if (!group) throw new NotFoundException(`Group ${id} not found`);
    return group;
  }

  /**
   * ✅ Thêm nhiều channel vào group (có kiểm tra user và tránh trùng)
   * @param userId ID user
   * @param groupId ID group
   * @param channelIds danh sách channel cần thêm
   * @returns group đã cập nhật
   */
  async addChannelsToGroup(
    userId: number,
    groupId: number,
    channelIds: number[],
  ): Promise<GroupChannelChat> {
    const group = await this.getGroupDetail(userId, groupId);

    // Tìm toàn bộ channel theo ID
    const channels = await this.channelRepo.findBy({ id: In(channelIds) });
    if (channels.length === 0) {
      throw new NotFoundException(
        `No channels found for ids: ${channelIds.join(", ")}`,
      );
    }

    // Lọc ra các channel chưa có trong group
    const existingIds = new Set(group.channels.map((c) => c.id));
    const newChannels = channels.filter((c) => !existingIds.has(c.id));

    // Chỉ thêm nếu có channel mới
    if (newChannels.length > 0) {
      group.channels.push(...newChannels);
      await this.groupRepo.save(group);
    }

    return group;
  }

  /**
   * ✅ Xóa nhiều channel ra khỏi group (có kiểm tra user)
   * @param userId ID user
   * @param groupId ID group
   * @param channelIds danh sách channel cần xoá khỏi group
   * @returns group sau khi xoá, + danh sách removedIds / notFoundIds để log/UI
   */
  async removeChannelsFromGroup(
    userId: number,
    groupId: number,
    channelIds: number[],
  ): Promise<{
    group: GroupChannelChat;
    removedIds: number[];
    notFoundIds: number[];
  }> {
    const group = await this.getGroupDetail(userId, groupId);

    // Nếu group không có channel nào thì trả về sớm
    if (!group.channels || group.channels.length === 0) {
      return { group, removedIds: [], notFoundIds: channelIds };
    }

    const currentIds = new Set(group.channels.map((c) => c.id));
    const removedIds = channelIds.filter((id) => currentIds.has(id));
    const notFoundIds = channelIds.filter((id) => !currentIds.has(id));

    // Xóa những channel có trong group
    if (removedIds.length > 0) {
      group.channels = group.channels.filter((c) => !removedIds.includes(c.id));
      await this.groupRepo.save(group);
    }

    return { group, removedIds, notFoundIds };
  }

  /**
   * ✅ Cập nhật thông tin group (hiện tại chỉ hỗ trợ đổi tên)
   * @param userId ID user
   * @param groupId ID group
   * @param name tên mới của group
   * @returns group đã cập nhật
   */
  async updateGroup(
    userId: number,
    groupId: number,
    name: string,
  ): Promise<GroupChannelChat> {
    const group = await this.getGroupDetail(userId, groupId);

    group.name = name;
    return await this.groupRepo.save(group);
  }

  /**
   * ✅ Xóa toàn bộ group (có kiểm tra user)
   * @param userId ID user
   * @param groupId ID group cần xóa
   * @returns HttpResult success
   */
  async deleteGroup(userId: number, groupId: number): Promise<HttpResult> {
    const group = await this.groupRepo.findOne({
      where: { id: groupId, userId },
    });
    if (!group) throw new NotFoundException(`Group ${groupId} not found`);

    await this.groupRepo.remove(group);
    return { success: true, message: "Delete successfully" };
  }

  /**
   * ✅ Xóa channel khỏi tất cả groups của user
   * → Được gọi khi disconnect page/channel để tự động cleanup
   * @param userId ID user
   * @param channelIds danh sách channel IDs cần xóa khỏi tất cả groups
   * @returns số lượng groups đã được cập nhật
   */
  async removeChannelsFromAllGroups(
    userId: number,
    channelIds: number[],
  ): Promise<{ affectedGroups: number; removedChannels: number }> {
    if (!channelIds?.length) {
      return { affectedGroups: 0, removedChannels: 0 };
    }

    // Lấy tất cả groups của user có chứa các channels cần xóa
    const groups = await this.groupRepo
      .createQueryBuilder("group")
      .leftJoinAndSelect("group.channels", "channel")
      .where("group.userId = :userId", { userId })
      .andWhere("channel.id IN (:...channelIds)", { channelIds })
      .getMany();

    if (groups.length === 0) {
      return { affectedGroups: 0, removedChannels: 0 };
    }

    let totalRemoved = 0;

    // Xóa channels khỏi từng group
    for (const group of groups) {
      const channelIdsSet = new Set(channelIds);
      const originalLength = group.channels.length;
      
      group.channels = group.channels.filter((c) => !channelIdsSet.has(c.id));
      
      totalRemoved += originalLength - group.channels.length;
      
      await this.groupRepo.save(group);
    }

    return {
      affectedGroups: groups.length,
      removedChannels: totalRemoved,
    };
  }
}
