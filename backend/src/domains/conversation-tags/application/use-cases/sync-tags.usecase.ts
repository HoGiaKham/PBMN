import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { TagEntity } from "../../domain/entities/tag.entity";
import { SyncTagsDto } from "../dto/sync-tags.dto";
import {
  ITagRepository,
  TagRepositoryToken,
} from "../../domain/repositories/tag.repository.interface";

/**
 * Use case: Đồng bộ tags từ channel nguồn sang các channel đích
 *
 * Logic:
 * 1. Validate source channel và tags tồn tại
 * 2. Validate destination channels khác source
 * 3. Với mỗi destination channel:
 *    - Lấy danh sách tags hiện có
 *    - Với mỗi tag từ source:
 *      + Nếu đã tồn tại tag cùng name:
 *        * replaceExisting = true: Update color và properties
 *        * replaceExisting = false: Skip
 *      + Nếu chưa tồn tại: Tạo mới với cùng globalKey
 * 4. Return thống kê kết quả
 */
@Injectable()
export class SyncTagsUseCase {
  constructor(
    @Inject(TagRepositoryToken)
    private readonly tagRepository: ITagRepository,
  ) {}

  async execute(
    userId: string,
    dto: SyncTagsDto,
  ): Promise<{
    success: boolean;
    summary: {
      sourceChannel: string;
      destinationChannels: string[];
      totalTagsProcessed: number;
      created: number;
      updated: number;
      skipped: number;
    };
    details: Array<{
      channelId: string;
      created: number;
      updated: number;
      skipped: number;
    }>;
  }> {
    // Validate source channel và tags
    const sourceTags = await this.tagRepository.findByIds(dto.tagIds);
    if (sourceTags.length === 0) {
      throw new BadRequestException("Không tìm thấy tags nào để đồng bộ");
    }

    // Validate tất cả tags thuộc về source channel
    const invalidTags = sourceTags.filter(
      (tag) => tag.channelId !== dto.sourceChannelId,
    );
    if (invalidTags.length > 0) {
      throw new BadRequestException(
        `Các tags sau không thuộc về source channel: ${invalidTags.map((t) => t.name).join(", ")}`,
      );
    }

    // Validate destination channels khác source
    if (dto.destinationChannelIds.includes(dto.sourceChannelId)) {
      throw new BadRequestException(
        "Destination channels không được chứa source channel",
      );
    }

    // Lấy tất cả tags hiện có của tất cả destination channels trong 1 query
    const allDestinationTags = await this.tagRepository.findByChannelIds(
      dto.destinationChannelIds,
    );

    // Group tags theo channelId để dễ xử lý
    const tagsByChannel = new Map<string, Map<string, TagEntity>>();
    for (const tag of allDestinationTags) {
      if (!tagsByChannel.has(tag.channelId)) {
        tagsByChannel.set(tag.channelId, new Map());
      }
      tagsByChannel.get(tag.channelId)!.set(tag.name.toLowerCase(), tag);
    }

    // Khởi tạo counters
    let totalCreated = 0;
    let totalUpdated = 0;
    let totalSkipped = 0;
    const details: Array<{
      channelId: string;
      created: number;
      updated: number;
      skipped: number;
    }> = [];

    // Chuẩn bị bulk operations
    const tagsToCreate: Array<Partial<TagEntity>> = [];
    const tagsToUpdate: Array<{ id: string; data: Partial<TagEntity> }> = [];
    const tagsToDelete: string[] = [];

    // Process từng destination channel
    for (const destChannelId of dto.destinationChannelIds) {
      const channelResult = {
        channelId: destChannelId,
        created: 0,
        updated: 0,
        skipped: 0,
      };

      const existingTagsMap = tagsByChannel.get(destChannelId) || new Map();

      // Nếu syncExact = true, xóa tất cả tags không có trong source
      if (dto.syncExact) {
        const sourceTagNames = new Set(
          sourceTags.map((t) => t.name.toLowerCase()),
        );

        existingTagsMap.forEach((existingTag) => {
          if (!sourceTagNames.has(existingTag.name.toLowerCase())) {
            tagsToDelete.push(existingTag.id);
          }
        });
      }

      // Process từng source tag
      for (const sourceTag of sourceTags) {
        const existingTag = existingTagsMap.get(sourceTag.name.toLowerCase());

        if (existingTag) {
          // Tag đã tồn tại
          if (dto.replaceExisting || dto.syncExact) {
            // Chuẩn bị update
            tagsToUpdate.push({
              id: existingTag.id,
              data: {
                color: sourceTag.color,
                globalKey: sourceTag.globalKey,
              },
            });
            channelResult.updated++;
            totalUpdated++;
          } else {
            // Skip tag này
            channelResult.skipped++;
            totalSkipped++;
          }
        } else {
          // Tag chưa tồn tại -> Chuẩn bị tạo mới
          tagsToCreate.push({
            name: sourceTag.name,
            color: sourceTag.color,
            channelId: destChannelId,
            globalKey: sourceTag.globalKey,
            createdBy: userId,
          });
          channelResult.created++;
          totalCreated++;
        }
      }

      details.push(channelResult);
    }

    // Bulk delete (nếu syncExact)
    if (tagsToDelete.length > 0) {
      await this.tagRepository.bulkDelete(tagsToDelete);
    }

    // Bulk create và update
    if (tagsToCreate.length > 0) {
      await this.tagRepository.bulkCreate(tagsToCreate);
    }

    if (tagsToUpdate.length > 0) {
      await this.tagRepository.bulkUpdate(tagsToUpdate);
    }

    return {
      success: true,
      summary: {
        sourceChannel: dto.sourceChannelId,
        destinationChannels: dto.destinationChannelIds,
        totalTagsProcessed: totalCreated + totalUpdated + totalSkipped,
        created: totalCreated,
        updated: totalUpdated,
        skipped: totalSkipped,
      },
      details,
    };
  }
}
