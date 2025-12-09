import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ResourceNotFoundException } from "src/common/exceptions";
import { CreateQuickReplyTemplateDto } from "./dto/create-quick-reply-template.dto";
import { UpdateQuickReplyTemplateDto } from "./dto/update-quick-reply-template.dto";
import { CreateTopicDto } from "./dto/create-topic.dto";
import { UpdateTopicDto } from "./dto/update-topic.dto";
import { SyncTemplatesDto } from "./dto/sync-templates.dto";
import { QuickReplyTemplateMessageEntity } from "./entities/quick-reply-template-message.entity";
import { QuickReplyTemplateEntity } from "./entities/quick-reply-template.entity";
import { QuickReplyTemplateTopicEntity } from "./entities/quick-reply-template-topic.entity";
import { IQuickReplyTemplateRepository } from "./repositories/quick-reply-template.repository.interface";
import { IQuickReplyTemplateTopicRepository } from "./repositories/quick-reply-template-topic.repository.interface";
import {
  QuickReplyTemplateRepositoryToken,
  QuickReplyTemplateTopicRepositoryToken,
} from "src/shared/tokens/di.tokens";

/**
 * Service quản lý template tin nhắn nhanh theo channel với topics
 * CRUD đầy đủ cho quick reply templates và topics
 */
@Injectable()
export class QuickReplyTemplateService {
  constructor(
    @Inject(QuickReplyTemplateRepositoryToken)
    private readonly templateRepository: IQuickReplyTemplateRepository,
    @Inject(QuickReplyTemplateTopicRepositoryToken)
    private readonly topicRepository: IQuickReplyTemplateTopicRepository,
    @InjectRepository(QuickReplyTemplateMessageEntity)
    private readonly messageRepository: Repository<QuickReplyTemplateMessageEntity>,
  ) {}

  // ========================================================================
  // TOPIC MANAGEMENT
  // ========================================================================

  /**
   * Lấy topics theo channelId
   */
  async getTopicsByChannelId(
    channelId: string,
  ): Promise<QuickReplyTemplateTopicEntity[]> {
    return this.topicRepository.findByChannelId(channelId);
  }

  /**
   * Lấy topics theo nhiều channelIds
   */
  async getTopicsByChannelIds(
    channelIds: string[],
  ): Promise<QuickReplyTemplateTopicEntity[]> {
    return this.topicRepository.findByChannelIds(channelIds);
  }

  /**
   * Tạo topic mới
   */
  async createTopic(
    userId: string,
    dto: CreateTopicDto,
  ): Promise<QuickReplyTemplateTopicEntity> {
    const existingTopic = await this.topicRepository.findByNameAndChannelId(
      dto.name,
      dto.channelId,
    );
    if (existingTopic) {
      throw new ConflictException(
        `Topic "${dto.name}" đã tồn tại trong channel này`,
      );
    }

    return this.topicRepository.create({
      name: dto.name,
      color: dto.color || "#3B82F6",
      channelId: dto.channelId,
      createdBy: userId,
    });
  }

  /**
   * Cập nhật topic
   */
  async updateTopic(
    _userId: string,
    id: string,
    dto: UpdateTopicDto,
  ): Promise<QuickReplyTemplateTopicEntity> {
    const topic = await this.topicRepository.findById(id);
    if (!topic) {
      throw new ResourceNotFoundException("Topic", id);
    }

    if (dto.name && dto.name !== topic.name) {
      const existingTopic = await this.topicRepository.findByNameAndChannelId(
        dto.name,
        topic.channelId,
      );
      if (existingTopic) {
        throw new ConflictException(
          `Topic "${dto.name}" đã tồn tại trong channel này`,
        );
      }
    }

    // @ts-ignore - Interface đã được override để sử dụng string ID
    await this.topicRepository.update(id, dto);
    const updated = await this.topicRepository.findById(id);
    if (!updated) {
      throw new ResourceNotFoundException("Topic", id);
    }

    return updated;
  }

  /**
   * Xóa topic (SET NULL cho templates thuộc topic này)
   */
  async deleteTopic(id: string): Promise<void> {
    const topic = await this.topicRepository.findById(id);
    if (!topic) {
      throw new ResourceNotFoundException("Topic", id);
    }

    // TypeORM sẽ tự động SET NULL cho topicId trong templates do onDelete: "SET NULL"
    // @ts-ignore - Interface đã được override để sử dụng string ID
    await this.topicRepository.delete(id);
  }

  // ========================================================================
  // TEMPLATE MANAGEMENT
  // ========================================================================

  /**
   * Tạo template mới cho một channel
   */
  async create(
    userId: string,
    dto: CreateQuickReplyTemplateDto,
  ): Promise<QuickReplyTemplateEntity> {
    const { messages, ...templateData } = dto;

    // Nếu không có order được chỉ định, tự động set order = max(order) + 1
    let order = dto.order;
    if (order === undefined || order === null) {
      const maxOrder = await this.templateRepository.getMaxOrderByChannelId(dto.channelId);
      order = maxOrder + 1;
    }

    const template = await this.templateRepository.create({
      ...templateData,
      isActive: dto.isActive ?? true,
      order,
      createdBy: userId,
    });

    // Tạo messages
    if (messages && messages.length > 0) {
      const messageEntities = messages.map((msg) => {
        const messageEntity = new QuickReplyTemplateMessageEntity();
        Object.assign(messageEntity, msg);
        messageEntity.templateId = template.id;
        return messageEntity;
      });

      await this.messageRepository.save(messageEntities);
    }

    const result = await this.templateRepository.findByIdWithMessages(
      template.id,
    );
    return result || template;
  }

  /**
   * Lấy template theo ID
   */
  async findById(id: string): Promise<QuickReplyTemplateEntity> {
    const template = await this.templateRepository.findByIdWithMessages(id);
    if (!template) {
      throw new ResourceNotFoundException("Template", id);
    }
    return template;
  }

  /**
   * Lấy tất cả template của một channel
   */
  async findByChannelId(
    channelId: string,
  ): Promise<QuickReplyTemplateEntity[]> {
    return this.templateRepository.findByChannelId(channelId);
  }

  /**
   * Lấy tất cả template của nhiều channels (cho group chat)
   */
  async findByChannelIds(
    channelIds: string[],
  ): Promise<QuickReplyTemplateEntity[]> {
    return this.templateRepository.findByChannelIds(channelIds);
  }

  /**
   * Cập nhật template
   */
  async update(
    userId: string,
    id: string,
    dto: UpdateQuickReplyTemplateDto,
  ): Promise<QuickReplyTemplateEntity> {
    const template = await this.templateRepository.findByIdWithMessages(id);
    if (!template) {
      throw new ResourceNotFoundException("Template", id);
    }

    const { messages, ...templateData } = dto;
    const updateData: Partial<QuickReplyTemplateEntity> = {
      ...templateData,
      updatedBy: userId,
    };

    // @ts-ignore - Interface đã được override để sử dụng string ID
    await this.templateRepository.update(id, updateData);

    // Cập nhật messages nếu có
    if (messages) {
      // Xóa messages cũ
      await this.messageRepository.delete({ templateId: id });

      // Tạo messages mới
      if (messages.length > 0) {
        const messageEntities = messages.map((msg) => {
          const messageEntity = new QuickReplyTemplateMessageEntity();
          Object.assign(messageEntity, msg);
          messageEntity.templateId = id;
          return messageEntity;
        });

        await this.messageRepository.save(messageEntities);
      }
    }

    const updated = await this.templateRepository.findByIdWithMessages(id);
    if (!updated) {
      throw new ResourceNotFoundException("Template", id);
    }

    return updated;
  }

  /**
   * Xóa template
   */
  async delete(id: string): Promise<void> {
    const template = await this.templateRepository.findByIdWithMessages(id);
    if (!template) {
      throw new ResourceNotFoundException("Template", id);
    }

    // @ts-ignore - Interface đã được override để sử dụng string ID
    await this.templateRepository.delete(id);
  }

  // ========================================================================
  // TEMPLATE SYNCHRONIZATION
  // ========================================================================

  /**
   * Đồng bộ templates từ channel nguồn sang các channel đích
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
  async syncTemplates(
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
