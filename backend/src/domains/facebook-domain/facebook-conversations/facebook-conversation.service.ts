import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";

@Injectable()
export class FacebookConversationService {
  constructor(
    @InjectRepository(FacebookConversationEntity)
    private readonly conversationRepo: Repository<FacebookConversationEntity>,
  ) { }

  async getByChannelId(
    channelId: number,
  ): Promise<FacebookConversationEntity[]> {
    return this.conversationRepo.find({
      where: { channelId },
      order: { lastMessageAt: "DESC" },
      relations: ["channel", "assignee"],
    });
  }

  async getByGroupIds(groupIds: number[]) {
    if (!groupIds.length) return []
    console.log(Array.isArray(groupIds));

    if (!Array.isArray(groupIds) || groupIds.length === 0) {
      console.log(123);

      return [];
    }

    const qb = this.conversationRepo.createQueryBuilder('c')
      .leftJoinAndSelect('c.assignee', 'assignee')
      .where('c.channelId IN (:...ids)', { ids: groupIds })
      .orderBy('c.lastMessageAt', 'DESC')

    return qb.getMany()
  }
  /**
   * Tạo hoặc cập nhật conversation dựa vào conversationId + channelId
   */
  async upsertConversation(data: {
    conversationId: string;
    psid: string;
    userName?: string;
    snippet?: string;
    unreadCount?: number;
    lastMessageAt?: Date;
    channelId: number;
  }): Promise<void> {
    const existing = await this.conversationRepo.findOne({
      where: {
        conversationId: data.conversationId,
        channelId: data.channelId,
      },
    });

    if (existing) {
      await this.conversationRepo.update(
        { id: existing.id },
        {
          snippet: data.snippet,
          unreadCount: data.unreadCount ?? 0,
          lastMessageAt: data.lastMessageAt,
          userName: data.userName,
        },
      );
    } else {
      await this.conversationRepo.insert({
        conversationId: data.conversationId,
        psid: data.psid,
        userName: data.userName,
        snippet: data.snippet,
        unreadCount: data.unreadCount ?? 0,
        lastMessageAt: data.lastMessageAt,
        channelId: data.channelId,
      });
    }
  }

  /**
   * Upsert nhiều conversations một lượt (dùng Promise.all)
   */
  async upsertMany(
    conversations: {
      conversationId: string;
      psid: string;
      userName?: string;
      snippet?: string;
      unreadCount?: number;
      lastMessageAt?: Date;
      channelId: number;
    }[],
  ): Promise<void> {
    if (conversations.length === 0) return;
    await Promise.all(
      conversations.map((conv) => this.upsertConversation(conv)),
    );
    // await this.conversationRepo
    //   .createQueryBuilder()
    //   .insert()
    //   .into(FacebookConversationEntity)
    //   .values(conversations)
    //   .orUpdate(
    //     [
    //       "userName",
    //       "snippet",
    //       "unreadCount",
    //       "lastMessageAt",
    //       "psid", // optional: nếu muốn update psid khi có thay đổi
    //     ],
    //     ["conversationId", "channelId"], // cột để xác định trùng
    //   )
    //   .execute();
  }
}
