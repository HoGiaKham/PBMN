import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ResourceNotFoundException } from "src/common/exceptions";
import { CreateQuickReplyTemplateDto } from "./dto/create-quick-reply-template.dto";
import { UpdateQuickReplyTemplateDto } from "./dto/update-quick-reply-template.dto";
import { CreateTopicDto } from "./dto/create-topic.dto";
import { UpdateTopicDto } from "./dto/update-topic.dto";
import { QuickReplyTemplateMessageEntity } from "./entities/quick-reply-template-message.entity";
import { QuickReplyTemplateEntity } from "./entities/quick-reply-template.entity";
import { QuickReplyTemplateTopicEntity } from "./entities/quick-reply-template-topic.entity";
import {
  QuickReplyTemplateRepositoryToken,
  IQuickReplyTemplateRepository,
} from "./repositories/quick-reply-template.repository.interface";
import {
  QuickReplyTemplateTopicRepositoryToken,
  IQuickReplyTemplateTopicRepository,
} from "./repositories/quick-reply-template-topic.repository.interface";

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
  async getTopicsByChannelId(channelId: number): Promise<QuickReplyTemplateTopicEntity[]> {
    return this.topicRepository.findByChannelId(channelId);
  }

  /**
   * Lấy topics theo nhiều channelIds
   */
  async getTopicsByChannelIds(channelIds: number[]): Promise<QuickReplyTemplateTopicEntity[]> {
    return this.topicRepository.findByChannelIds(channelIds);
  }

  /**
   * Tạo topic mới
   */
  async createTopic(userId: number, dto: CreateTopicDto): Promise<QuickReplyTemplateTopicEntity> {
    const existingTopic = await this.topicRepository.findByNameAndChannelId(dto.name, dto.channelId);
    if (existingTopic) {
      throw new ConflictException(`Topic "${dto.name}" đã tồn tại trong channel này`);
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
  async updateTopic(userId: number, id: string, dto: UpdateTopicDto): Promise<QuickReplyTemplateTopicEntity> {
    const topic = await this.topicRepository.findById(id);
    if (!topic) {
      throw new ResourceNotFoundException("Topic", id);
    }

    if (dto.name && dto.name !== topic.name) {
      const existingTopic = await this.topicRepository.findByNameAndChannelId(dto.name, topic.channelId);
      if (existingTopic) {
        throw new ConflictException(`Topic "${dto.name}" đã tồn tại trong channel này`);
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
  async create(userId: number, dto: CreateQuickReplyTemplateDto): Promise<QuickReplyTemplateEntity> {
    const { messages, ...templateData } = dto;
    
    const template = await this.templateRepository.create({
      ...templateData,
      isActive: dto.isActive ?? true,
      order: dto.order ?? 0,
      createdBy: userId,
    });

    // Tạo messages
    if (messages && messages.length > 0) {
      const messageEntities = messages.map(msg => {
        const messageEntity = new QuickReplyTemplateMessageEntity();
        Object.assign(messageEntity, msg);
        messageEntity.templateId = template.id;
        return messageEntity;
      });
      
      await this.messageRepository.save(messageEntities);
    }

    const result = await this.templateRepository.findByIdWithMessages(template.id);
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
  async findByChannelId(channelId: number): Promise<QuickReplyTemplateEntity[]> {
    return this.templateRepository.findByChannelId(channelId);
  }

  /**
   * Lấy tất cả template của nhiều channels (cho group chat)
   */
  async findByChannelIds(channelIds: number[]): Promise<QuickReplyTemplateEntity[]> {
    return this.templateRepository.findByChannelIds(channelIds);
  }

  /**
   * Cập nhật template
   */
  async update(
    userId: number,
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
        const messageEntities = messages.map(msg => {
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

}

