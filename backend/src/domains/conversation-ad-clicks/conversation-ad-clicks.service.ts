import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ConversationAdClickEntity } from "./entities/conversation-ad-click.entity";

export interface CreateConversationAdClickDto {
  psid: string;
  channelId: string;
  adId: string;
  source: string;
  postId?: string;
  adTitle?: string;
  videoUrl?: string;
  photoUrl?: string;
  timestamp: Date;
  conversationId?: string;
}

@Injectable()
export class ConversationAdClicksService {

  constructor(
    @InjectRepository(ConversationAdClickEntity)
    private readonly repo: Repository<ConversationAdClickEntity>,
  ) { }

  /**
   * Tạo conversation ad click mới
   */
  async create(
    dto: CreateConversationAdClickDto,
  ): Promise<ConversationAdClickEntity> {
    const adClick = this.repo.create(dto);
    const saved = await this.repo.save(adClick);
    return saved;
  }
}
