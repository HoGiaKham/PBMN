import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ResourceNotFoundException } from "src/common/exceptions";
import { CreateConversationQuickReplyTemplateDto } from "./dto/create-conversation-quick-reply-template.dto";
import { UpdateConversationQuickReplyTemplateDto } from "./dto/update-conversation-quick-reply-template.dto";
import { TemplateMessageEntity } from "./entities/template-message.entity";
import { ConversationQuickReplyTemplateEntity } from "./entities/conversation-quick-reply-template.entity";
import {
  ConversationQuickReplyTemplateRepositoryToken,
  IConversationQuickReplyTemplateRepository,
} from "./repositories/conversation-quick-reply-template.repository.interface";

/**
 * Service quản lý template tin nhắn nhanh
 * CRUD đầy đủ cho quick reply templates
 */
@Injectable()
export class ConversationQuickReplyTemplateService {
  constructor(
    @Inject(ConversationQuickReplyTemplateRepositoryToken)
    private readonly templateRepository: IConversationQuickReplyTemplateRepository,
    @InjectRepository(TemplateMessageEntity)
    private readonly messageRepository: Repository<TemplateMessageEntity>,
  ) {}

  /**
   * Tạo template mới
   */
  async create(userId: number, dto: CreateConversationQuickReplyTemplateDto): Promise<ConversationQuickReplyTemplateEntity> {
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
        const messageEntity = new TemplateMessageEntity();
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
   * Lấy tất cả template
   */
  async findAll(): Promise<ConversationQuickReplyTemplateEntity[]> {
    return this.templateRepository.findAll();
  }

  /**
   * Lấy template theo ID
   */
  async findById(id: string): Promise<ConversationQuickReplyTemplateEntity> {
    const template = await this.templateRepository.findByIdWithMessages(id);
    if (!template) {
      throw new ResourceNotFoundException("Template", id);
    }
    return template;
  }

  /**
   * Lấy tất cả template của một user
   */
  async findAllByUserId(userId: number): Promise<ConversationQuickReplyTemplateEntity[]> {
    return this.templateRepository.findAllByUserId(userId);
  }

  /**
   * Cập nhật template
   */
  async update(
    userId: number,
    id: string,
    dto: UpdateConversationQuickReplyTemplateDto,
  ): Promise<ConversationQuickReplyTemplateEntity> {
    const template = await this.templateRepository.findByIdWithMessages(id);
    if (!template) {
      throw new ResourceNotFoundException("Template", id);
    }

    const { messages, ...templateData } = dto;
    const updateData: Partial<ConversationQuickReplyTemplateEntity> = {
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
          const messageEntity = new TemplateMessageEntity();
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
