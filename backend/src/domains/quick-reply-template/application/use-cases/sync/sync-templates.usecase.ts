import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  QuickReplyTemplateRepositoryToken,
  QuickReplyTemplateTopicRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateRepository } from "../../../domain/repositories/quick-reply-template.repository.interface";
import { IQuickReplyTemplateTopicRepository } from "../../../domain/repositories/quick-reply-template-topic.repository.interface";
import { QuickReplyTemplateEntity } from "../../../domain/entities/quick-reply-template.entity";
import { QuickReplyTemplateMessageEntity } from "../../../domain/entities/quick-reply-template-message.entity";
import { SyncTemplatesDto } from "../../dto/sync-templates.dto";

/**
 * Use case: Đồng bộ templates từ channel nguồn sang các channel đích
 *
 * Logic:
 * 1. Validate source channel và templates tồn tại
 * 2. Validate destination channels khác source
 * 3. Với mỗi destination channel:
 *    - Với mỗi template từ source:
 *      + Nếu template có topic:
 *        * Tìm hoặc tạo topic cùng tên trong destination
 *      + Tạo template mới với messages
 *      + Gắn vào topic tương ứng (nếu có)
 * 4. Return thống kê kết quả
 */
@Injectable()
export class SyncTemplatesUseCase {
  constructor(
    @Inject(QuickReplyTemplateRepositoryToken)
    private readonly templateRepository: IQuickReplyTemplateRepository,
    @Inject(QuickReplyTemplateTopicRepositoryToken)
    private readonly topicRepository: IQuickReplyTemplateTopicRepository,
    @InjectRepository(QuickReplyTemplateMessageEntity)
    private readonly messageRepository: Repository<QuickReplyTemplateMessageEntity>,
  ) {}

  async execute(
    userId: string,
    dto: SyncTemplatesDto,
  ): Promise<{
    success: boolean;
    summary: {
      sourceChannel: string;
      destinationChannels: string[];
      totalTemplatesProcessed: number;
      created: number;
      topicsCreated: number;
    };
    details: Array<{
      channelId: string;
      created: number;
      topicsCreated: number;
    }>;
  }> {
    // Validate source templates - bulk query
    const sourceTemplates = await this.templateRepository.findByIdsWithMessages(
      dto.templateIds,
    );

    const validTemplates = sourceTemplates;
    if (validTemplates.length === 0) {
      throw new BadRequestException("Không tìm thấy templates nào để đồng bộ");
    }

    // Validate tất cả templates thuộc về source channel
    const invalidTemplates = validTemplates.filter(
      (t) => t.channelId !== dto.sourceChannelId,
    );
    if (invalidTemplates.length > 0) {
      throw new BadRequestException(
        `Các templates không thuộc về source channel`,
      );
    }

    // Validate destination channels khác source
    if (dto.destinationChannelIds.includes(dto.sourceChannelId)) {
      throw new BadRequestException(
        "Destination channels không được chứa source channel",
      );
    }

    // Khởi tạo counters
    let totalCreated = 0;
    let totalTopicsCreated = 0;
    const details: Array<{
      channelId: string;
      created: number;
      topicsCreated: number;
    }> = [];

    // Lấy tất cả topics hiện có của tất cả destination channels trong 1 query
    const allDestinationTopics = await this.topicRepository.findByChannelIds(
      dto.destinationChannelIds,
    );

    // Group topics theo channelId
    const topicsByChannel = new Map<string, Map<string, string>>(); // channelId -> Map(topicName -> topicId)
    for (const topic of allDestinationTopics) {
      if (!topicsByChannel.has(topic.channelId)) {
        topicsByChannel.set(topic.channelId, new Map());
      }
      topicsByChannel
        .get(topic.channelId)!
        .set(topic.name.toLowerCase(), topic.id);
    }

    // Lấy tất cả templates hiện có trong destination channels
    const allDestinationTemplates =
      await this.templateRepository.findByChannelIds(dto.destinationChannelIds);

    // Group templates theo channelId
    const templatesByChannel = new Map<string, QuickReplyTemplateEntity[]>();
    for (const template of allDestinationTemplates) {
      if (!templatesByChannel.has(template.channelId)) {
        templatesByChannel.set(template.channelId, []);
      }
      templatesByChannel.get(template.channelId)!.push(template);
    }

    // Chuẩn bị bulk operations
    const topicsToCreate: Array<{
      channelId: string;
      name: string;
      color: string;
      tempKey: string;
    }> = [];
    const templatesToCreate: Array<{
      channelId: string;
      topicTempKey?: string; // Temporary key để link với topic sẽ tạo
      topicId?: string; // ID của topic đã tồn tại
      isActive: boolean;
      order: number;
      sourceTemplate: QuickReplyTemplateEntity;
    }> = [];
    const templatesToDelete: string[] = [];

    // Process từng destination channel để chuẩn bị data
    for (const destChannelId of dto.destinationChannelIds) {
      const channelResult = {
        channelId: destChannelId,
        created: 0,
        topicsCreated: 0,
      };

      // Nếu syncExact = true, đánh dấu xóa tất cả templates hiện có trong destination channel
      if (dto.syncExact) {
        const existingTemplates = templatesByChannel.get(destChannelId) || [];
        for (const existingTemplate of existingTemplates) {
          templatesToDelete.push(existingTemplate.id);
        }
      }

      const topicMap =
        topicsByChannel.get(destChannelId) ?? new Map<string, string>();
      if (!topicsByChannel.has(destChannelId)) {
        topicsByChannel.set(destChannelId, topicMap);
      }
      const newTopicsInChannel = new Map<string, string>(); // topicName -> tempKey

      // Process từng source template
      for (const sourceTemplate of validTemplates) {
        let destinationTopicId: string | undefined;
        let topicTempKey: string | undefined;

        // Xử lý topic nếu có
        if (sourceTemplate.topic) {
          const topicNameLower = sourceTemplate.topic.name.toLowerCase();

          if (topicMap.has(topicNameLower)) {
            // Topic đã tồn tại
            destinationTopicId = topicMap.get(topicNameLower);
          } else if (newTopicsInChannel.has(topicNameLower)) {
            // Topic sẽ được tạo (đã add vào queue)
            topicTempKey = newTopicsInChannel.get(topicNameLower);
          } else {
            // Cần tạo topic mới
            topicTempKey = `${destChannelId}_${topicNameLower}_${Date.now()}`;
            newTopicsInChannel.set(topicNameLower, topicTempKey);
            topicsToCreate.push({
              channelId: destChannelId,
              name: sourceTemplate.topic.name,
              color: sourceTemplate.topic.color,
              tempKey: topicTempKey,
            });
            channelResult.topicsCreated++;
            totalTopicsCreated++;
          }
        }

        // Chuẩn bị tạo template
        templatesToCreate.push({
          channelId: destChannelId,
          topicTempKey,
          topicId: destinationTopicId,
          isActive: sourceTemplate.isActive,
          order: sourceTemplate.order,
          sourceTemplate,
        });

        channelResult.created++;
        totalCreated++;
      }

      details.push(channelResult);
    }

    // Bulk delete templates nếu cần (syncExact)
    if (templatesToDelete.length > 0) {
      await this.templateRepository.bulkDelete(templatesToDelete);
    }

    // Bulk create topics trước
    const createdTopicsMap = new Map<string, string>(); // tempKey -> topicId
    if (topicsToCreate.length > 0) {
      const topicsData = topicsToCreate.map((topicData) => ({
        name: topicData.name,
        color: topicData.color,
        channelId: topicData.channelId,
        createdBy: userId,
      }));

      const createdTopics = await this.topicRepository.bulkCreate(topicsData);

      // Map tempKey -> topicId
      topicsToCreate.forEach((topicData, index) => {
        createdTopicsMap.set(topicData.tempKey, createdTopics[index].id);
      });
    }

    // Bulk create templates và messages
    for (const templateData of templatesToCreate) {
      // Resolve topicId
      let finalTopicId = templateData.topicId;
      if (templateData.topicTempKey) {
        finalTopicId = createdTopicsMap.get(templateData.topicTempKey);
      }

      // Tạo template
      const newTemplate = await this.templateRepository.create({
        channelId: templateData.channelId,
        topicId: finalTopicId,
        isActive: templateData.isActive,
        order: templateData.order,
        createdBy: userId,
      });

      // Copy messages
      if (
        templateData.sourceTemplate.messages &&
        templateData.sourceTemplate.messages.length > 0
      ) {
        const messageEntities = templateData.sourceTemplate.messages.map(
          (msg) => {
            const messageEntity = new QuickReplyTemplateMessageEntity();
            messageEntity.text = msg.text;

            // Copy attachments nhưng xóa attachmentId (vì attachmentId là của Facebook page cụ thể)
            messageEntity.attachments = msg.attachments
              ? msg.attachments.map((attachment: any) => {
                  // eslint-disable-next-line @typescript-eslint/no-unused-vars
                  const { attachmentId, ...attachmentWithoutId } = attachment;
                  return attachmentWithoutId;
                })
              : undefined;

            messageEntity.order = msg.order;
            messageEntity.templateId = newTemplate.id;
            return messageEntity;
          },
        );

        await this.messageRepository.save(messageEntities);
      }
    }

    return {
      success: true,
      summary: {
        sourceChannel: dto.sourceChannelId,
        destinationChannels: dto.destinationChannelIds,
        totalTemplatesProcessed: validTemplates.length,
        created: totalCreated,
        topicsCreated: totalTopicsCreated,
      },
      details,
    };
  }
}

