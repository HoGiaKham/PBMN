import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TagEntity } from "../../domain/entities/tag.entity";
import { AssignTagDto } from "../dto/assign-tag.dto";
import {
  ITagRepository,
  TagRepositoryToken,
} from "../../domain/repositories/tag.repository.interface";
import {
  IConversationTagPivotRepository,
  ConversationTagPivotRepositoryToken,
} from "../../domain/repositories/conversation-tag-pivot.repository.interface";
import { ResourceNotFoundException } from "src/common/exceptions";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

/**
 * Use case: Gắn tag vào conversation
 */
@Injectable()
export class AssignTagUseCase {
  constructor(
    @Inject(TagRepositoryToken)
    private readonly tagRepository: ITagRepository,
    @Inject(ConversationTagPivotRepositoryToken)
    private readonly pivotRepository: IConversationTagPivotRepository,
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(userId: string, dto: AssignTagDto): Promise<TagEntity> {
    // Kiểm tra tag tồn tại
    const tag = await this.tagRepository.findById(dto.tagId);
    if (!tag) {
      throw new ResourceNotFoundException("Tag", dto.tagId);
    }

    // Kiểm tra đã gắn chưa
    const existing = await this.pivotRepository.findByConversationIdAndTagId(
      dto.conversationId,
      dto.tagId,
    );
    if (existing) {
      throw new ConflictException("Tag đã được gắn vào conversation này");
    }

    // Lấy conversation để biết channelId
    const conversation = await this.conversationRepo.findOne({
      where: { id: dto.conversationId },
    });
    if (!conversation) {
      throw new ResourceNotFoundException("Conversation", dto.conversationId);
    }

    // Gắn tag
    await this.pivotRepository.create({
      conversationId: dto.conversationId,
      tagId: dto.tagId,
      assignedBy: userId,
    });

    // Emit socket event đến room của channel
    const roomId = `channel:${conversation.channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${conversation.channelId}:changes`,
      {
        changes: [
          {
            type: "tag",
            verb: "add",
            conversationId: dto.conversationId,
            tag: tag,
          },
        ],
      } as any,
    );

    return tag;
  }
}
