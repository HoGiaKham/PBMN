import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { GetTagsByChannelIdsUseCase } from "../../../conversation-tags/application/use-cases/get-tags-by-channel-ids.usecase";
import { FindTemplatesByChannelIdsUseCase } from "../../../quick-reply-template/application/use-cases/templates/find-templates-by-channel-ids.usecase";
import { AccountChannel } from "../../domain/entities/account-channel.entity";
import {
  ChannelSettingsDto,
  ChannelSettingsResponseDto,
} from "../dto/channel-settings-response.dto";

/**
 * Use case: Lấy settings cho nhiều channels
 * Chỉ gồm: tags và quick reply templates
 */
@Injectable()
export class GetChannelSettingsUseCase {
  constructor(
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    private readonly getTagsByChannelIdsUseCase: GetTagsByChannelIdsUseCase,
    private readonly findTemplatesByChannelIdsUseCase: FindTemplatesByChannelIdsUseCase,
  ) {}

  async execute(
    userId: string,
    channelIds: string[],
  ): Promise<ChannelSettingsResponseDto> {
    if (channelIds.length === 0) {
      return { settings: {} };
    }

    // Fetch tags, templates, và users đã kết nối channel song song
    const [tags, templates, connectedUsers] = await Promise.all([
      this.getTagsByChannelIdsUseCase.execute(channelIds),
      this.findTemplatesByChannelIdsUseCase.execute(channelIds),
      // Lấy danh sách user đã kết nối tới các channel (từ account_channel)
      this.accountChannelRepo
        .createQueryBuilder("ac")
        .leftJoin("ac.user", "user")
        .select([
          "ac.channelId AS channelId",
          "user.id AS userId",
          "user.fullName AS fullName",
        ])
        .where("ac.channelId IN (:...channelIds)", { channelIds })
        .andWhere("ac.isActive = :isActive", { isActive: true })
        .getRawMany<{ channelid: string; userid: string; fullname: string }>(),
    ]);

    // Group tags theo channelId
    const tagsByChannelId = tags.reduce(
      (acc, tag) => {
        if (!acc[tag.channelId]) {
          acc[tag.channelId] = [];
        }
        acc[tag.channelId].push(tag);
        return acc;
      },
      {} as Record<string, typeof tags>,
    );

    // Group templates theo channelId
    const templatesByChannelId = templates.reduce(
      (acc, template) => {
        if (!acc[template.channelId]) {
          acc[template.channelId] = [];
        }
        acc[template.channelId].push(template);
        return acc;
      },
      {} as Record<string, typeof templates>,
    );

    // Group users theo channelId và deduplicate theo userId
    const usersByChannelId = connectedUsers.reduce(
      (acc, row) => {
        const { channelid, userid, fullname } = row;
        if (!acc[channelid]) {
          acc[channelid] = new Map<string, { id: string; fullName: string }>();
        }
        acc[channelid].set(userid, { id: userid, fullName: fullname });
        return acc;
      },
      {} as Record<string, Map<string, { id: string; fullName: string }>>,
    );

    // Tạo settings map cho từng channel
    const settingsMap: Record<string, ChannelSettingsDto> = {};

    channelIds.forEach((channelId) => {
      settingsMap[channelId] = {
        channelId,
        tags: tagsByChannelId[channelId] || [],
        quickTemplateMessages: templatesByChannelId[channelId] || [],
        users: Array.from(usersByChannelId[channelId]?.values() || []),
      };
    });

    return { settings: settingsMap };
  }
}
