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
    filterGroupId?: string; // Filter trực tiếp theo groupId (groupUserId)
    flowId?: string; // Filter theo flow ID
    // Time filtering
    fromDate?: string; // Filter theo thời gian từ ngày (ISO string hoặc YYYY-MM-DD)
    toDate?: string; // Filter theo thời gian đến ngày (ISO string hoặc YYYY-MM-DD)
    dateFilterType?: "createdAt" | "orderCreatedAt"; // Loại filter: createdAt hoặc orderCreatedAt
    orderFromDate?: string; // Filter theo ngày tạo đơn hàng (từ ngày) - ISO string (deprecated)
    orderToDate?: string; // Filter theo ngày tạo đơn hàng (đến ngày) - ISO string (deprecated)
    hasOrder?: boolean; // Filter theo có đơn hàng hay không (true: có đơn hàng, false: không có đơn hàng)
    // Order by
    orderBy?: string; // Sắp xếp theo: assignedUser, createdAt, updatedAt
    orderDirection?: "ASC" | "DESC"; // Hướng sắp xếp: ASC, DESC
    // Filter theo isPendingInteraction
    isPendingInteraction?: boolean; // Filter theo isPendingInteraction (true: có, false: không, undefined: không check)
    // Filter theo tác nghiệp chưa được gán
    isUnassigned?: boolean; // Filter theo tác nghiệp chưa được gán (flowId, assignedUserId, groupUserId đều null)
    isUnassignedAdsUser?: boolean; // Filter theo tác nghiệp chưa được gán adsUser (adsUserId IS NULL)
    // Marketing mode: filter theo adsUserIds thay vì group-based filtering
    isMarketingMode?: boolean; // Nếu true, sẽ filter theo adsUserIds thay vì memberGroupIds/leaderGroupIds
    adsUserIds?: string[]; // Danh sách adsUserId để filter (dùng trong marketing mode)
    isUpdateFlowPermission: boolean; // Quyền để xem những tác nghiệp chưa có luồng
  }): Promise<{
    data: TelesalesTaskEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<TelesalesTaskEntity | null>;

  /**
   * Tìm task theo conversationId, psid, hoặc phones từ metadata
   * Chỉ lấy task có is_complete = false
   */
  findByConversationIdOrPsidOrPhones(
    conversationId?: string,
    psid?: string,
    phones?: Array<{ international: string; national: string; raw: string }>,
  ): Promise<TelesalesTaskEntity | null>;

  /**
   * Tìm task theo conversationId hoặc psid từ metadata
   * Bao gồm cả task đã complete (is_complete = true) và chưa complete (is_complete = false)
   */
  findByConversationIdIncludeComplete(
    conversationId?: string,
  ): Promise<TelesalesTaskEntity | null>;

  /**
   * Tìm task theo phones (international hoặc national)
   * Bao gồm cả task đã complete (is_complete = true) và chưa complete (is_complete = false)
   */
  findByPhonesIncludeComplete(
    phones: Array<{ international: string; national: string; raw: string }>,
  ): Promise<TelesalesTaskEntity | null>;

  /**
   * Tìm các task gần đây theo phones, sắp xếp theo createdAt DESC
   * @param phones Mảng phones để tìm kiếm
   * @param limit Số lượng task tối đa trả về (mặc định 10)
   * @returns Mảng các task tìm được, sắp xếp theo thời gian gần đây nhất
   */
  findRecentTasksByPhones(
    phones: Array<{ international: string; national: string; raw: string }>,
    limit?: number,
  ): Promise<TelesalesTaskEntity[]>;

  // /**
  //  * Tìm task theo conversationId, psid, hoặc phones từ metadata
  //  * Bao gồm cả task đã complete (is_complete = true) và chưa complete (is_complete = false)
  //  * @deprecated Sử dụng findByConversationIdOrPsidIncludeComplete hoặc findByPhonesIncludeComplete thay thế
  //  */
  // findByConversationIdOrPsidOrPhonesIncludeComplete(
  //   conversationId?: string,
  //   psid?: string,
  //   phones?: Array<{ international: string; national: string; raw: string }>,
  // ): Promise<TelesalesTaskEntity | null>;

  create(data: Partial<TelesalesTaskEntity>): Promise<TelesalesTaskEntity>;

  update(
    id: string,
    data: Partial<TelesalesTaskEntity>,
  ): Promise<TelesalesTaskEntity>;

  delete(id: string): Promise<void>;

  /**
   * Xóa nhiều tasks cùng lúc
   */
  deleteMany(ids: string[]): Promise<number>;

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
