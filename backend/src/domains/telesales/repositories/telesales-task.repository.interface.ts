import { TelesalesTaskEntity } from "../entities/telesales-task.entity";

export interface ITelesalesTaskRepository {
  findAll(params: {
    phone?: string;
    customerName?: string;
    status?: string;
    statusId?: string;
    statusIds?: string[];
    assignedUserId?: string;
    adsUserId?: string;
    sourceType?: string;
    search?: string;
    page?: number;
    limit?: number;
    // Group-based filtering
    memberGroupIds?: string[]; // Groups mà user chỉ là MEMBER - chỉ lấy task của chính user
    leaderGroupIds?: string[]; // Groups mà user là LEADER/MANAGER - lấy task của tất cả thành viên
    userId?: string; // User ID để filter trong member groups
  }): Promise<{
    data: TelesalesTaskEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<TelesalesTaskEntity | null>;

  /**
   * Tìm task theo conversationId hoặc psid từ metadata
   */
  findByConversationIdOrPsid(
    conversationId?: string,
    psid?: string,
  ): Promise<TelesalesTaskEntity | null>;

  create(data: Partial<TelesalesTaskEntity>): Promise<TelesalesTaskEntity>;

  update(
    id: string,
    data: Partial<TelesalesTaskEntity>,
  ): Promise<TelesalesTaskEntity>;

  delete(id: string): Promise<void>;

  /**
   * Count tasks theo statusId và isPendingInteraction
   */
  countByStatus(
    statusId: string,
    assignedUserId?: string,
    memberGroupIds?: string[],
    leaderGroupIds?: string[],
    userId?: string,
  ): Promise<{ total: number; pendingInteraction: number }>;
}
