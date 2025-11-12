import { Injectable } from "@nestjs/common";
import { DataSource, Repository } from "typeorm";
import { ChatMessageReceipt } from "../entities/chat-message-receipt.entity";

@Injectable()
export class ChatMessageReceiptRepository extends Repository<ChatMessageReceipt> {
  constructor(private readonly dataSource: DataSource) {
    super(ChatMessageReceipt, dataSource.manager);
  }
}

