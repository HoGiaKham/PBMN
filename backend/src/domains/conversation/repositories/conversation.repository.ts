import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { FindOptionsWhere, Repository } from "typeorm";
import { BaseRepository } from "src/common/base/base.repository";
import { ConversationEntity } from "../entities/conversation.entity";
import { IConversationRepository } from "./conversation.repository.interface";
import { GetConversationsSearchDto } from "../application/dtos/get-conversations-search.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { buildPhoneSearchVariants } from "src/common/helper/handle-phone-number.helper";

/**
 * TypeORM implementation của IConversationRepository
 * Kế thừa BaseRepository cho CRUD operations
 */
@Injectable()
export class ConversationRepository
  extends BaseRepository<ConversationEntity>
  implements IConversationRepository
{
  constructor(
    @InjectRepository(ConversationEntity)
    protected readonly repository: Repository<ConversationEntity>,
  ) {
    super(repository);
  }

  async findByIdWithRelations(id: string): Promise<ConversationEntity | null> {
    return this.repository
      .createQueryBuilder("conversation")
      .leftJoinAndSelect("conversation.channel", "channel")
      .leftJoinAndSelect("conversation.assignedUser", "assignedUser")
      .leftJoinAndSelect("conversation.assignedByUser", "assignedByUser")
      .where("conversation.id = :id", { id })
      .getOne();
  }

  async upsertByConditions(
    where: FindOptionsWhere<ConversationEntity>,
    payload: Partial<ConversationEntity>,
  ): Promise<ConversationEntity> {
    const existing = await this.repository.findOne({ where });

    if (existing) {
      const merged = this.repository.merge(existing, payload);
      return this.repository.save(merged);
    }

    const entity = this.repository.create({
      ...where,
      ...payload,
    } as ConversationEntity);

    return this.repository.save(entity);
  }

  async unassign(conversationId: string): Promise<void> {
    await this.repository.update(
      { id: conversationId },
      {
        assignedUserId: null as any,
        assignedByUserId: null as any,
      },
    );
  }

  async search(
    userId: string,
    query: GetConversationsSearchDto,
  ): Promise<PaginatedResult<ConversationEntity>> {
    let channelIds: string[] = [];

    if (query.type === "channel" && query.id) {
      channelIds = [query.id];
    } else if (query.type === "group" && query.id) {
      const rows = await this.repository.query(
        `SELECT channel_id FROM group_channel_channels WHERE group_id = $1`,
        [query.id],
      );
      channelIds = rows.map((r: any) => r.channel_id?.toString()).filter(Boolean);
    }

    if (!Array.isArray(channelIds) || channelIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: query.page ?? 1,
        limit: query.limit ?? 50,
      };
    }

    const {
      page = 1,
      limit = 50,
      search,
      tagIds,
      unread,
      hasPhone,
      readByMe,
      fromDate,
      toDate,
      adIds,
    } = query;

    const qb = this.repository
      .createQueryBuilder("c")
      .leftJoin("c.channel", "channel")
      .leftJoin("c.assignedUser", "assignedUser")
      .leftJoin("c.assignedByUser", "assignedByUser")
      .addSelect([
        "channel.id",
        "channel.providerName",
        "channel.provider",
        "channel.providerId",
      ])
      .addSelect(["assignedUser.id", "assignedUser.fullName"])
      .addSelect(["assignedByUser.id", "assignedByUser.fullName"])
      .where("c.channel_id IN (:...channelIds)", { channelIds });

    // Xử lý search text nếu có
    if (search && search.trim()) {
      const trimmedSearch = search.trim();
      const searchTerm = `%${trimmedSearch}%`;
      const phoneVariants = buildPhoneSearchVariants(trimmedSearch);

      const searchParams: Record<string, string> = {
        search: searchTerm,
      };

      const phoneConditions: string[] = [];
      phoneConditions.push(
        `(c.phone_numbers IS NOT NULL AND jsonb_typeof(c.phone_numbers) = 'array' AND EXISTS (SELECT 1 FROM jsonb_array_elements(c.phone_numbers) AS phone_elem WHERE phone_elem->>'international' ILIKE :search OR phone_elem->>'national' ILIKE :search OR phone_elem->>'raw' ILIKE :search))`,
      );

      phoneVariants.forEach((variant, index) => {
        const paramKey = `phoneSearch${index}`;
        searchParams[paramKey] = `%${variant}%`;
        phoneConditions.push(
          `(c.phone_numbers IS NOT NULL AND jsonb_typeof(c.phone_numbers) = 'array' AND EXISTS (SELECT 1 FROM jsonb_array_elements(c.phone_numbers) AS phone_elem WHERE phone_elem->>'international' ILIKE :${paramKey} OR phone_elem->>'national' ILIKE :${paramKey} OR phone_elem->>'raw' ILIKE :${paramKey}))`,
        );
      });

      qb.andWhere(
        `(${[
          "c.user_name ILIKE :search",
          ...phoneConditions,
        ].join(" OR ")})`,
        searchParams,
      );
    }

    // Xử lý filter theo tags nếu có
    if (tagIds && tagIds.length > 0) {
      qb.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .select("ct.conversation_id")
          .from("conversation_tags", "ct")
          .innerJoin("tags", "t", "t.id = ct.tag_id")
          .where("ct.conversation_id = c.id")
          .andWhere("t.global_key IN (:...tagIds)", { tagIds })
          .getQuery();
        return `c.id IN ${subQuery}`;
      });
    }

    // Xử lý filter unread nếu có
    if (unread === true) {
      qb.andWhere("(c.is_read = :isRead AND c.unread_count > :unreadCount)", {
        isRead: false,
        unreadCount: 0,
      });
    }

    // Xử lý filter phone number
    if (hasPhone === true) {
      qb.andWhere(
        `c.phone_numbers IS NOT NULL AND jsonb_typeof(c.phone_numbers) = 'array' AND jsonb_array_length(c.phone_numbers) > 0`,
      );
    } else if (hasPhone === false) {
      qb.andWhere(
        `(c.phone_numbers IS NULL OR jsonb_typeof(c.phone_numbers) != 'array' OR jsonb_array_length(c.phone_numbers) = 0)`,
      );
    }

    // Xử lý filter readByMe
    if (readByMe === true) {
      qb.andWhere(
        "(c.seen_by IS NOT NULL AND jsonb_typeof(c.seen_by::jsonb) = 'array' AND EXISTS (SELECT 1 FROM jsonb_array_elements(c.seen_by::jsonb) AS seen WHERE seen->>'userId' = :userId))",
        { userId },
      );
    }

    // Xử lý filter theo khoảng thời gian
    if (fromDate) {
      qb.andWhere("c.last_message_at >= :fromDate", { fromDate });
    }
    if (toDate) {
      qb.andWhere("c.last_message_at <= :toDate", { toDate });
    }

    // Xử lý filter theo adIds trong referral
    if (adIds && adIds.length > 0) {
      qb.andWhere(
        `(c.referral IS NOT NULL AND jsonb_typeof(c.referral::jsonb) = 'array' AND EXISTS (SELECT 1 FROM jsonb_array_elements(c.referral::jsonb) AS ref_elem WHERE ref_elem->>'adId' IN (:...adIds)))`,
        { adIds },
      );
    }

    // Optimized sorting
    qb.addSelect(
      `CASE WHEN c.is_read = FALSE AND c.unread_count > 0 THEN 0 ELSE 1 END`,
      "priority"
    );

    qb.orderBy("priority", "ASC")
      .addOrderBy("c.lastMessageAt", "DESC")
      .addOrderBy("c.lastInboundMessageAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }
}
