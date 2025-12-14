import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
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
    userId: string,
    name: string,
    channelIds?: string[],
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
  async getGroups(userId: string): Promise<GroupChannelChat[]> {
    return this.groupRepo.find({
      where: { userId },
      relations: ["channels"],
    });
  }

  /**
   * ✅ Lấy chi tiết 1 group theo ID + userId
   * → Dùng cho các thao tác update, add/remove channel để kiểm tra quyền
   * → Load channels kèm account_channel (filtered by userId + isActive)
   * @param userId ID user
   * @param id ID group
   * @returns GroupChannelChat hoặc throw NotFoundException nếu không tồn tại
   */
  async getGroupDetail(userId: string, id: string): Promise<GroupChannelChat> {
    const group = await this.groupRepo
      .createQueryBuilder("group")
      .leftJoinAndSelect("group.channels", "channel")
      .leftJoinAndSelect(
        "channel.accountChannels",
        "accountChannel",
        "accountChannel.userId = :userId AND accountChannel.isActive = :isActive",
        { userId, isActive: true },
      )
      .where("group.id = :id", { id })
      .andWhere("group.userId = :userId", { userId })
      .getOne();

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
    userId: string,
    groupId: string,
    channelIds: string[],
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
    const newChannelIds = channels
      .filter((c) => !existingIds.has(c.id))
      .map((c) => c.id);

    // Chỉ thêm nếu có channel mới
    if (newChannelIds.length > 0) {
      // Insert trực tiếp vào bảng join table để tránh cascade issues
      const values = newChannelIds.map((channelId) => ({
        group_id: groupId,
        channel_id: channelId,
      }));

      await this.groupRepo
        .createQueryBuilder()
        .insert()
        .into("group_channel_channels")
        .values(values)
        .execute();
    }

    // Reload group để có dữ liệu mới nhất
    return this.getGroupDetail(userId, groupId);
  }

  /**
   * ✅ Xóa nhiều channel ra khỏi group (có kiểm tra user)
   * @param userId ID user
   * @param groupId ID group
   * @param channelIds danh sách channel cần xoá khỏi group
   * @returns group sau khi xoá, + danh sách removedIds / notFoundIds để log/UI
   */
  async removeChannelsFromGroup(
    userId: string,
    groupId: string,
    channelIds: string[],
  ): Promise<{
    group: GroupChannelChat;
    removedIds: string[];
    notFoundIds: string[];
  }> {
    const group = await this.getGroupDetail(userId, groupId);

    // Nếu group không có channel nào thì trả về sớm
    if (!group.channels || group.channels.length === 0) {
      return { group, removedIds: [], notFoundIds: channelIds };
    }

    const normalizedIds = channelIds.map((id) => id.toString());
    const currentIds = new Set(group.channels.map((c) => c.id));
    const removedIds = normalizedIds.filter((id) => currentIds.has(id));
    const notFoundIds = normalizedIds.filter((id) => !currentIds.has(id));

    // Xóa những channel có trong group - Delete trực tiếp từ join table
    if (removedIds.length > 0) {
      await this.groupRepo
        .createQueryBuilder()
        .delete()
        .from("group_channel_channels")
        .where("group_id = :groupId", { groupId })
        .andWhere("channel_id IN (:...channelIds)", { channelIds: removedIds })
        .execute();
    }

    // Reload group để có dữ liệu mới nhất
    const updatedGroup = await this.getGroupDetail(userId, groupId);
    return { group: updatedGroup, removedIds, notFoundIds };
  }

  /**
   * ✅ Cập nhật thông tin group (hiện tại chỉ hỗ trợ đổi tên)
   * @param userId ID user
   * @param groupId ID group
   * @param name tên mới của group
   * @returns group đã cập nhật
   */
  async updateGroup(
    userId: string,
    groupId: string,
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
  async deleteGroup(userId: string, groupId: string): Promise<HttpResult> {
    const group = await this.groupRepo.findOne({
      where: { id: groupId, userId: userId },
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
    userId: number | string,
    channelIds: Array<string | number>,
  ): Promise<{ affected: number }> {
    if (!channelIds?.length) {
      return { affected: 0 };
    }

    const normalizedIds = channelIds.map((id) => id.toString());

    // Xóa trực tiếp từ bảng join table
    const result = await this.groupRepo
      .createQueryBuilder()
      .delete()
      .from("group_channel_channels")
      .where(
        "group_id IN (SELECT id FROM group_channel_chat WHERE userId = :userId)",
        { userId },
      )
      .andWhere("channel_id IN (:...channelIds)", { channelIds: normalizedIds })
      .execute();

    return {
      affected: result.affected || 0,
    };
  }
}
