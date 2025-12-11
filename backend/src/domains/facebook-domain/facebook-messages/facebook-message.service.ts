import { Inject, Injectable } from "@nestjs/common";
import { IMessageRepository } from "src/domains/message/domain/repositories/message.repository.interface";
import { MessageRepositoryToken } from "src/shared/tokens/di.tokens";
import { MessageEntity } from "src/domains/message/domain/entities/message.entity";

/**
 * Service xử lý tin nhắn Facebook Messenger
 * Chỉ giữ lại các methods delegate đến MessageRepository
 * Các logic phức tạp đã được tách thành use cases riêng
 */
@Injectable()
export class FacebookMessageService {
  constructor(
    @Inject(MessageRepositoryToken)
    private readonly messageRepository: IMessageRepository,
  ) {}

  /**
   * Lấy danh sách tin nhắn theo conversation ID với pagination
   * Sắp xếp theo thời gian gửi (mới nhất → cũ nhất) để load messages gần đây trước
   * Sử dụng cursor-based pagination (sentAt) để tránh duplicate khi có tin nhắn mới
   *
   * @param conversationId - ID của conversation
   * @param limit - Số lượng messages tối đa (mặc định 50)
   * @param cursor - sentAt timestamp để bắt đầu load (exclusive) - messages cũ hơn cursor này
   * @returns Array messages và hasMore flag
   */
  async getMessagesByConversationPaginated(
    conversationId: string,
    limit: number = 50,
    cursor?: Date,
  ): Promise<{ messages: MessageEntity[]; hasMore: boolean }> {
    return this.messageRepository.findPaginatedByConversation(
      conversationId,
      limit,
      cursor,
    );
  }

  /**
   * Tìm tin nhắn theo Facebook message ID
   */
  async getByMessageId(messageId: string) {
    return this.messageRepository.findByMessageId(messageId);
  }

  /**
   * Tạo hoặc cập nhật tin nhắn (upsert)
   *
   * Sử dụng upsert để tránh race condition khi Facebook gửi duplicate webhooks
   * - Nếu messageId đã tồn tại VÀ là template (RECEIPT, GENERIC, BUTTON, MEDIA) → SKIP update (bảo vệ template data)
   * - Nếu messageId đã tồn tại VÀ là MESSAGE thường → update data
   * - Nếu messageId chưa tồn tại → insert mới
   *
   * ⚠️ Template messages không được update để tránh mất data từ internal
   *
   * @param data - Thông tin message cần lưu
   * @returns Message entity đã lưu
   */
  async createMessage(data: Partial<MessageEntity>) {
    return this.messageRepository.upsertMessage(data);
  }

  /**
   * Xóa tin nhắn theo ID
   */
  async deleteMessage(id: string) {
    return this.messageRepository.delete(id);
  }

  /**
   * Update delivery status cho các messages
   * Set isSent = true cho các messages có messageId trong danh sách mids
   *
   * @param mids - Danh sách message IDs (mids) từ delivery webhook
   * @returns Số lượng messages đã được update
   */
  async updateDelivery(mids: string[]): Promise<number> {
    return this.messageRepository.updateDeliveryByMids(mids);
  }

  /**
   * Tìm các mids chưa hoàn thành (không tồn tại hoặc isSent = false)
   * Sau khi update delivery, select lại các messages theo mids để verify
   *
   * @param mids - Danh sách message IDs (mids) cần kiểm tra
   * @returns Danh sách mids chưa hoàn thành
   */
  async findIncompleteMids(mids: string[]): Promise<string[]> {
    if (!mids.length) {
      return [];
    }

    const messages = await this.messageRepository.findByMessageIds(mids);

    const completedMessageIds = new Set(
      messages.filter((msg) => msg.isSent).map((msg) => msg.messageId),
    );

    return mids.filter((mid) => !completedMessageIds.has(mid));
  }
}
