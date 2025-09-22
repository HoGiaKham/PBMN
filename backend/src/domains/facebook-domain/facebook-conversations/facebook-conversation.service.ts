import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";
import { Repository } from "typeorm";

@Injectable()
export class FacebookConversationService {
  constructor(
    @InjectRepository(FacebookConversationEntity)
    private readonly conversationRepo: Repository<FacebookConversationEntity>,
  ) {}

  async getByChannelId(
    channelId: number,
  ): Promise<FacebookConversationEntity[]> {
    return this.conversationRepo.find({
      where: { channelId },
      order: { lastMessageAt: "DESC" },
      relations: ["channel", "assignee"],
    });
  }
}
