import { BadRequestException, Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { OrderItemEntity } from "src/domains/orders/domain/entities/order-item.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { UserGroupEntity } from "src/domains/user-groups/domain/entities/user-group.entity";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { formatDateToYMD } from "src/common/helper/date-time.helper";
import { OrderStatus } from "src/shared/enums/order.enums";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  TaskPerformanceRequestDto,
  TaskMarketingPerformanceResponseDto,
  TaskPerformanceGroupDto,
  TaskPerformanceUserDto,
  NewCustomerStatsDto,
  OldCustomerStatsDto,
  TotalRevenueStatsDto,
} from "../dto/task-performance.dto";

@Injectable()
export class GetReportMarketingPerformanceUseCase {

  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly telesalesTaskRepo: Repository<TelesalesTaskEntity>,
    @InjectRepository(OrderEntity)
    private readonly orderRepo: Repository<OrderEntity>,
    @InjectRepository(OrderItemEntity)
    private readonly orderItemRepo: Repository<OrderItemEntity>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserGroupEntity)
    private readonly userGroupRepo: Repository<UserGroupEntity>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly userGroupMemberRepo: Repository<UserGroupMemberEntity>,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * list of users for the team leader
   * Kiểm tra user có phải là leader, nếu có thì return list user id trong nhóm
   * */
  async getListUserId(userId: string): Promise<string[]> {
    // Lấy tất cả groups mà user là leader hoặc manager
    const leaderMemberships = await this.userGroupMemberRepo.find({
      where: {
        userId,
        role: In([UserGroupRole.LEAD]),
      },
      select: ["groupId"],
    });

    // Nếu không phải leader ở bất kỳ group nào, chỉ return userId của chính họ
    if (leaderMemberships.length === 0) {
      return [userId];
    }

    // Lấy tất cả groupIds mà user là leader
    const leaderGroupIds = leaderMemberships.map((m) => m.groupId);

    // Lấy tất cả members trong các groups đó
    const groupMembers = await this.userGroupMemberRepo.find({
      where: {
        groupId: In(leaderGroupIds),
      },
      select: ["userId"],
    });

    // Trả về danh sách userIds duy nhất
    const userIds = Array.from(new Set(groupMembers.map((m) => m.userId)));
    return userIds;
  }

  async execute(
    userId: string,
    payload: TaskPerformanceRequestDto,
  ): Promise<TaskMarketingPerformanceResponseDto> {
    const isAdminPermission = await this.userRepository.hasPermission(
      userId,
      PERMISSIONS.ADMIN_SYSTEM,
    );

    /**
     * admin: bỏ qua
     * còn lại quyền lead và user thường thì lấy list ids
     */
    let listUserIdFilter: string[] = [];
    if (!isAdminPermission) {
      listUserIdFilter = await this.getListUserId(userId);
    }

    const start = new Date(payload.fromDate);
    const end = new Date(payload.toDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException("fromDate/toDate không hợp lệ");
    }

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    if (start > end) {
      throw new BadRequestException("fromDate phải nhỏ hơn hoặc bằng toDate");
    }

    // Query logic:
    // Contact: COUNT(*) từ telesales_task (group theo groupUserId và adsUserId)
    // ClosedOrders, Revenue, ProductCount: từ orders với assigned_user_id (group theo groupId từ user_group_member và assignedUserId)
    // Phân loại khách mới/cũ dựa trên is_old_customer trong orders

    // Query 1: Lấy contact từ telesales_task - group theo group_id từ user_group_member và adsUserId
    // Skip các task duplicate: duplicatePhoneSameFlow=true, duplicatePhoneSameChannel=true, hoặc duplicatePhoneDifferentChannel=false
    const contactQuery = this.telesalesTaskRepo
      .createQueryBuilder("task")
      .select("userGroupMember.group_id", "groupId")
      .addSelect("task.adsUserId", "userId")
      .addSelect("COUNT(DISTINCT task.id)", "contact")
      .leftJoin(
        "user_group_member",
        "userGroupMember",
        "userGroupMember.user_id = task.adsUserId",
      )
      .where("task.createdAt >= :start", { start })
      .andWhere("task.createdAt <= :end", { end })
      .andWhere("task.adsUserId IS NOT NULL")
      .andWhere("userGroupMember.group_id IS NOT NULL")

      // Skip nếu duplicatePhoneSameFlow = true
      // .andWhere(
      //   "(task.metadata->>'duplicatePhoneSameFlow' IS NULL OR task.metadata->>'duplicatePhoneSameFlow' != 'true')",
      // )
      // // Skip nếu duplicatePhoneSameChannel = true
      // .andWhere(
      //   "(task.metadata->>'duplicatePhoneSameChannel' IS NULL OR task.metadata->>'duplicatePhoneSameChannel' != 'true')",
      // )
      // // Skip nếu duplicatePhoneDifferentChannel = false (vẫn same flow)
      // .andWhere(
      //   "(task.metadata->>'duplicatePhoneDifferentChannel' IS NULL OR task.metadata->>'duplicatePhoneDifferentChannel' != 'false')",
      // )
      // .andWhere("task.adsUserId = '019a9b7f-5ea1-7d28-36b4-1d0b258d175e'")
      .groupBy("userGroupMember.group_id")
      .addGroupBy("task.adsUserId");

    // Filter theo listUserIdFilter nếu có
    if (listUserIdFilter.length > 0) {
      contactQuery.andWhere("task.adsUserId IN (:...listUserIdFilter)", {
        listUserIdFilter,
      });
    }

    // Query 2: Lấy closedOrders và revenue từ orders - group theo groupId và userId, phân loại khách mới/cũ
    const orderStatsQuery = this.orderRepo
      .createQueryBuilder("order")
      .select("userGroupMember.group_id", "groupId")
      .addSelect("teleSale.adsUserId", "userId")
      .addSelect("COUNT(DISTINCT order.id)", "closedOrders")
      .addSelect(
        "COALESCE(SUM(CAST(order.totalAmount AS DECIMAL)), 0)",
        "revenue",
      )
      .addSelect(
        "COUNT(DISTINCT CASE WHEN order.isOldCustomer = false THEN order.id END)",
        "newCustomerClosedOrders",
      )
      .addSelect(
        "COALESCE(SUM(CASE WHEN order.isOldCustomer = false THEN CAST(order.totalAmount AS DECIMAL) ELSE 0 END), 0)",
        "newCustomerRevenue",
      )
      .addSelect(
        "COUNT(DISTINCT CASE WHEN order.isOldCustomer = true THEN order.id END)",
        "oldCustomerClosedOrders",
      )
      .addSelect(
        "COALESCE(SUM(CASE WHEN order.isOldCustomer = true THEN CAST(order.totalAmount AS DECIMAL) ELSE 0 END), 0)",
        "oldCustomerRevenue",
      )
      .leftJoin("order.assignedUser", "assignedUser")
     
      .leftJoin("telesales_task", "teleSale", "teleSale.orderId = order.id")
      .leftJoin(
        "user_group_member",
        "userGroupMember",
        "userGroupMember.user_id = teleSale.adsUserId",
      )
      .where("order.createdAt >= :start", { start })
      .andWhere("order.createdAt <= :end", { end })
      .andWhere("order.assignedUserId IS NOT NULL")

      /**
       * chỉ cần có đơn thì lấy ra trước
       * sau này addfilter by status order
       * mặc định hiển thị ko tính đơn huỷ
       */
      .andWhere("order.orderStatus != :cancelledStatus", {
        cancelledStatus: OrderStatus.CANCELLED,
      })
      .andWhere("userGroupMember.group_id IS NOT NULL")
      .andWhere("teleSale.adsUserId IS NOT NULL")
      .groupBy("userGroupMember.group_id")
      .addGroupBy("teleSale.adsUserId");

    // Filter theo listUserIdFilter nếu có
    if (listUserIdFilter.length > 0) {
      orderStatsQuery.andWhere("teleSale.adsUserId IN (:...listUserIdFilter)", {
        listUserIdFilter,
      });
    }

    // Query 3: Lấy productCount từ order_items - group theo groupId từ user_group_member và adsUserId từ telesales_task
    const productCountQuery = this.orderRepo
      .createQueryBuilder("order")
      .select("userGroupMember2.group_id", "groupId")
      .addSelect("teleSale2.adsUserId", "userId")
      .addSelect(
        "COALESCE(SUM(CASE WHEN order.isOldCustomer = false THEN orderItem.quantity ELSE 0 END), 0)",
        "newCustomerProductCount",
      )
      .addSelect(
        "COALESCE(SUM(CASE WHEN order.isOldCustomer = true THEN orderItem.quantity ELSE 0 END), 0)",
        "oldCustomerProductCount",
      )
      .leftJoin("order.items", "orderItem")
      .leftJoin("telesales_task", "teleSale2", "teleSale2.orderId = order.id")
      .leftJoin(
        "user_group_member",
        "userGroupMember2",
        "userGroupMember2.user_id = teleSale2.adsUserId",
      )
      .where("order.createdAt >= :start", { start })
      .andWhere("order.createdAt <= :end", { end })
      .andWhere("order.orderStatus != :cancelledStatus", {
        cancelledStatus: OrderStatus.CANCELLED,
      })
      .andWhere("teleSale2.adsUserId IS NOT NULL")
      .andWhere("userGroupMember2.group_id IS NOT NULL")
      .groupBy("userGroupMember2.group_id")
      .addGroupBy("teleSale2.adsUserId");

    // Filter theo listUserIdFilter nếu có
    if (listUserIdFilter.length > 0) {
      productCountQuery.andWhere(
        "teleSale2.adsUserId IN (:...listUserIdFilter)",
        {
          listUserIdFilter,
        },
      );
    }

    const [contactResults, orderStatsResults, productCountResults] =
      await Promise.all([
        contactQuery.getRawMany<{
          groupId: string;
          userId: string;
          contact: string;
        }>(),
        orderStatsQuery.getRawMany<{
          groupId: string;
          userId: string;
          closedOrders: string;
          revenue: string;
          newCustomerClosedOrders: string;
          newCustomerRevenue: string;
          oldCustomerClosedOrders: string;
          oldCustomerRevenue: string;
        }>(),
        productCountQuery.getRawMany<{
          groupId: string;
          userId: string;
          newCustomerProductCount: string;
          oldCustomerProductCount: string;
        }>(),
      ]);

    // Tạo maps để merge dữ liệu từ 3 queries
    const contactMap = new Map<string, number>(
      contactResults.map((r) => [
        `${r.groupId}:${r.userId}`,
        parseInt(r.contact || "0", 10),
      ]),
    );
    const orderStatsMap = new Map<
      string,
      {
        closedOrders: number;
        revenue: number;
        newCustomerClosedOrders: number;
        newCustomerRevenue: number;
        oldCustomerClosedOrders: number;
        oldCustomerRevenue: number;
      }
    >(
      orderStatsResults.map((r) => [
        `${r.groupId}:${r.userId}`,
        {
          closedOrders: parseInt(r.closedOrders || "0", 10),
          revenue: parseFloat(r.revenue || "0"),
          newCustomerClosedOrders: parseInt(
            r.newCustomerClosedOrders || "0",
            10,
          ),
          newCustomerRevenue: parseFloat(r.newCustomerRevenue || "0"),
          oldCustomerClosedOrders: parseInt(
            r.oldCustomerClosedOrders || "0",
            10,
          ),
          oldCustomerRevenue: parseFloat(r.oldCustomerRevenue || "0"),
        },
      ]),
    );
    const newCustomerProductCountMap = new Map<string, number>(
      productCountResults.map((r) => [
        `${r.groupId}:${r.userId}`,
        parseInt(r.newCustomerProductCount || "0", 10),
      ]),
    );

    // Lấy tất cả groupId và userId từ contactResults (vì contact là nguồn chính)
    const allKeys = new Set<string>();
    contactResults.forEach((r) => {
      allKeys.add(`${r.groupId}:${r.userId}`);
    });
    orderStatsResults.forEach((r) => {
      allKeys.add(`${r.groupId}:${r.userId}`);
    });

    if (allKeys.size === 0) {
      return {
        range: {
          fromDate: formatDateToYMD(start),
          toDate: formatDateToYMD(end),
        },
        groups: [],
      };
    }

    // Lấy danh sách group IDs và user IDs
    const groupIds = Array.from(
      new Set(
        Array.from(allKeys)
          .map((key) => key.split(":")[0])
          .filter((id) => id),
      ),
    );
    const userIds = Array.from(
      new Set(
        Array.from(allKeys)
          .map((key) => key.split(":")[1])
          .filter((id) => id),
      ),
    );

    // Lấy thông tin groups và users
    const [groupEntities, userEntities] = await Promise.all([
      groupIds.length > 0
        ? this.userGroupRepo.find({
            where: { id: In(groupIds) },
            select: ["id", "name"],
          })
        : Promise.resolve([]),
      userIds.length > 0
        ? this.userRepo.find({
            where: { id: In(userIds) },
            select: ["id", "fullName"],
          })
        : Promise.resolve([]),
    ]);

    // Tạo maps để lookup
    const groupMap = new Map<string, string>(
      groupEntities.map((g) => [g.id, g.name] as [string, string]),
    );
    const userMap = new Map<string, string>(
      userEntities.map(
        (u) => [u.id, u.fullName || `User ${u.id}`] as [string, string],
      ),
    );

    // Group results theo groupId
    const groupStatsMap = new Map<
      string,
      {
        groupId: string;
        groupName: string;
        users: TaskPerformanceUserDto[];
      }
    >();

    // Tính toán và format kết quả - merge dữ liệu từ contact và orders
    Array.from(allKeys).forEach((key) => {
      const [groupId, userId] = key.split(":");
      const contact = contactMap.get(key) || 0;
      const orderStats = orderStatsMap.get(key) || {
        closedOrders: 0,
        revenue: 0,
        newCustomerClosedOrders: 0,
        newCustomerRevenue: 0,
        oldCustomerClosedOrders: 0,
        oldCustomerRevenue: 0,
      };
      const closedOrders = orderStats.closedOrders;
      const revenue = orderStats.revenue;

      // Khách hàng mới
      const newCustomerContact = contact; // Contact từ task (không phân loại được khách mới/cũ ở task level)
      const newCustomerClosedOrders = orderStats.newCustomerClosedOrders;
      const newCustomerRevenue = orderStats.newCustomerRevenue;
      const newCustomerProductCount = newCustomerProductCountMap.get(key) || 0;
      const newCustomerClosingRate =
        newCustomerContact > 0
          ? (newCustomerClosedOrders / newCustomerContact) * 100
          : 0;
      const newCustomerAverageOrderValue =
        newCustomerClosedOrders > 0
          ? newCustomerRevenue / newCustomerClosedOrders
          : 0;

      const newCustomer: NewCustomerStatsDto = {
        contact: newCustomerContact,
        closedOrders: newCustomerClosedOrders,
        closingRate: Number(newCustomerClosingRate.toFixed(2)),
        productCount: newCustomerProductCount,
        revenue: Number(newCustomerRevenue.toFixed(2)),
        averageOrderValue: Number(newCustomerAverageOrderValue.toFixed(2)),
      };

      // Khách hàng cũ
      const oldCustomerContact = contact; // Contact từ task (không phân loại được khách mới/cũ ở task level)
      const oldCustomerClosedOrders = orderStats.oldCustomerClosedOrders;
      const oldCustomerRevenue = orderStats.oldCustomerRevenue;
      const oldCustomerClosingRate =
        oldCustomerContact > 0
          ? (oldCustomerClosedOrders / oldCustomerContact) * 100
          : 0;
      const oldCustomerAverageOrderValue =
        oldCustomerClosedOrders > 0
          ? oldCustomerRevenue / oldCustomerClosedOrders
          : 0;

      const oldCustomer: OldCustomerStatsDto = {
        contact: oldCustomerContact,
        closedOrders: oldCustomerClosedOrders,
        revenue: Number(oldCustomerRevenue.toFixed(2)),
        averageOrderValue: Number(oldCustomerAverageOrderValue.toFixed(2)),
        closingRate: Number(oldCustomerClosingRate.toFixed(2)),
      };

      // Doanh số tổng - tính từ tổng contact, closedOrders, revenue
      const totalClosingRate = contact > 0 ? (closedOrders / contact) * 100 : 0;
      const totalAverageOrderValue =
        closedOrders > 0 ? revenue / closedOrders : 0;
      const totalRevenue: TotalRevenueStatsDto = {
        closingRate: Number(totalClosingRate.toFixed(2)),
        revenue: Number(revenue.toFixed(2)),
        averageOrderValue: Number(totalAverageOrderValue.toFixed(2)),
      };

      const userDto: TaskPerformanceUserDto = {
        userId,
        fullName: userMap.get(userId) || `User ${userId}`,
        newCustomer,
        oldCustomer,
        totalRevenue,
      };

      // Initialize group nếu chưa có
      if (!groupStatsMap.has(groupId)) {
        const groupName = groupMap.get(groupId) || `Group ${groupId}`;
        groupStatsMap.set(groupId, {
          groupId,
          groupName,
          users: [],
        });
      }

      // Thêm user vào group
      const groupStats = groupStatsMap.get(groupId)!;
      groupStats.users.push(userDto);
    });

    // Sort users trong mỗi group theo revenue descending
    groupStatsMap.forEach((groupStats) => {
      groupStats.users.sort(
        (a, b) => b.totalRevenue.revenue - a.totalRevenue.revenue,
      );
    });

    // Convert map to array
    const groups: TaskPerformanceGroupDto[] = Array.from(
      groupStatsMap.values(),
    ).map((groupStats) => ({
      groupId: groupStats.groupId,
      groupName: groupStats.groupName,
      users: groupStats.users,
    }));

    // Sort groups theo groupName
    groups.sort((a, b) => a.groupName.localeCompare(b.groupName));

    return {
      range: {
        fromDate: formatDateToYMD(start),
        toDate: formatDateToYMD(end),
      },
      groups,
    };
  }
}
