import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { formatDateToYMD } from "src/common/helper/date-time.helper";
import { buildUtcDateByBoundary } from "src/common/helper/timezone.helper";
import { OrderItemEntity } from "src/domains/orders/domain/entities/order-item.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { OrderStatus } from "src/shared/enums/order.enums";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { In, Repository } from "typeorm";
import {
  NewCustomerStatsDto,
  OldCustomerStatsDto,
  TaskPerformanceRequestDto,
  TaskPerformanceResponseDto,
  TaskPerformanceUserDto,
  TotalRevenueStatsDto,
} from "../dto/task-performance.dto";

@Injectable()
export class GetTaskPerformanceUseCase {
  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly telesalesTaskRepo: Repository<TelesalesTaskEntity>,
    @InjectRepository(OrderEntity)
    private readonly orderRepo: Repository<OrderEntity>,
    @InjectRepository(OrderItemEntity)
    private readonly orderItemRepo: Repository<OrderItemEntity>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly userGroupMemberRepo: Repository<UserGroupMemberEntity>,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) { }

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
    timezone: string,
  ): Promise<TaskPerformanceResponseDto> {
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
    const start = buildUtcDateByBoundary(payload.fromDate, timezone, 'start')
    const end = buildUtcDateByBoundary(payload.toDate, timezone, 'end')
    console.log(start, end);
    if (start > end) {
      throw new BadRequestException("fromDate phải nhỏ hơn hoặc bằng toDate");
    }

    // Query logic:
    // Contact: COUNT(*) từ telesales_task (group theo assignedUserId)
    // ClosedOrders, Revenue, ProductCount: từ orders với assigned_user_id (group theo assignedUserId)
    // Phân loại khách mới/cũ dựa trên is_old_customer trong orders

    // Query 1: Lấy contact từ telesales_task - group theo assignedUserId
    // Count contact phân loại theo isOldCustomer từ orders
    const contactQuery = this.telesalesTaskRepo
      .createQueryBuilder("task")
      .select("task.assignedUserId", "userId")
      .addSelect("COUNT(DISTINCT task.id)", "contact")
      .addSelect(
        "COUNT(DISTINCT CASE WHEN order.isOldCustomer = false THEN task.id END)",
        "newCustomerContact",
      )
      .addSelect(
        "COUNT(DISTINCT CASE WHEN order.isOldCustomer = true THEN task.id END)",
        "oldCustomerContact",
      )
      .leftJoin("task.order", "order")
      .where("task.createdAt >= :start", { start })
      .andWhere("task.createdAt <= :end", { end })
      .andWhere("task.assignedUserId IS NOT NULL")
      .groupBy("task.assignedUserId");

    // Filter theo listUserIdFilter nếu có
    if (listUserIdFilter.length > 0) {
      contactQuery.andWhere("task.assignedUserId IN (:...listUserIdFilter)", {
        listUserIdFilter,
      });
    }

    // Query 2: Lấy closedOrders và revenue từ orders - group theo userId, phân loại khách mới/cũ
    const orderStatsQuery = this.orderRepo
      .createQueryBuilder("order")
      .select("order.assignedUserId", "userId")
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
      .where("order.createdAt >= :start", { start })
      .andWhere("order.createdAt <= :end", { end })
      .andWhere("order.assignedUserId IS NOT NULL")
      /**
       * chỉ cần có đơn thì lấy ra trước
       * sau này addfilter by status order
       * mặc định hiển thị ko tính đơn huỷ
       */
      .andWhere("order.orderStatus != :cancelledStatus AND order.orderStatus != :newStatus", {
        cancelledStatus: OrderStatus.CANCELLED,
        newStatus: OrderStatus.NEW,
      })
      .groupBy("order.assignedUserId");

    // Filter theo listUserIdFilter nếu có
    if (listUserIdFilter.length > 0) {
      orderStatsQuery.andWhere("order.assignedUserId IN (:...listUserIdFilter)", {
        listUserIdFilter,
      });
    }

    // Query 3: Lấy productCount từ order_items - group theo userId, phân loại khách mới/cũ
    const productCountQuery = this.orderRepo
      .createQueryBuilder("order")
      .select("order.assignedUserId", "userId")
      .addSelect(
        "COALESCE(SUM(CASE WHEN order.isOldCustomer = false THEN orderItem.quantity ELSE 0 END), 0)",
        "newCustomerProductCount",
      )
      .addSelect(
        "COALESCE(SUM(CASE WHEN order.isOldCustomer = true THEN orderItem.quantity ELSE 0 END), 0)",
        "oldCustomerProductCount",
      )
      .leftJoin("order.items", "orderItem")
      .where("order.createdAt >= :start", { start })
      .andWhere("order.createdAt <= :end", { end })
      .andWhere("order.assignedUserId IS NOT NULL")
      .andWhere("order.orderStatus != :cancelledStatus", {
        cancelledStatus: OrderStatus.CANCELLED,
      })
      .groupBy("order.assignedUserId");

    // Filter theo listUserIdFilter nếu có
    if (listUserIdFilter.length > 0) {
      productCountQuery.andWhere("order.assignedUserId IN (:...listUserIdFilter)", {
        listUserIdFilter,
      });
    }

    const [contactResults, orderStatsResults, productCountResults] =
      await Promise.all([
        contactQuery.getRawMany<{
          userId: string;
          contact: string;
          newCustomerContact: string;
          oldCustomerContact: string;
        }>(),
        orderStatsQuery.getRawMany<{
          userId: string;
          closedOrders: string;
          revenue: string;
          newCustomerClosedOrders: string;
          newCustomerRevenue: string;
          oldCustomerClosedOrders: string;
          oldCustomerRevenue: string;
        }>(),
        productCountQuery.getRawMany<{
          userId: string;
          newCustomerProductCount: string;
          oldCustomerProductCount: string;
        }>(),
      ]);

    // Tạo maps để merge dữ liệu từ 3 queries
    const contactMap = new Map<string, number>(
      contactResults.map((r) => [
        r.userId,
        parseInt(r.contact || "0", 10),
      ]),
    );
    const newCustomerContactMap = new Map<string, number>(
      contactResults.map((r) => [
        r.userId,
        parseInt(r.newCustomerContact || "0", 10),
      ]),
    );
    const oldCustomerContactMap = new Map<string, number>(
      contactResults.map((r) => [
        r.userId,
        parseInt(r.oldCustomerContact || "0", 10),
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
        r.userId,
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
        r.userId,
        parseInt(r.newCustomerProductCount || "0", 10),
      ]),
    );

    // Lấy tất cả userId từ contactResults và orderStatsResults
    const allUserIds = new Set<string>();
    contactResults.forEach((r) => {
      if (r.userId) allUserIds.add(r.userId);
    });
    orderStatsResults.forEach((r) => {
      if (r.userId) allUserIds.add(r.userId);
    });

    if (allUserIds.size === 0) {
      return {
        range: {
          fromDate: formatDateToYMD(start),
          toDate: formatDateToYMD(end),
        },
        users: [],
      };
    }

    // Lấy thông tin users
    const userEntities = await this.userRepo.find({
      where: { id: In(Array.from(allUserIds)) },
      select: ["id", "fullName"],
    });

    // Tạo map để lookup
    const userMap = new Map<string, string>(
      userEntities.map(
        (u) => [u.id, u.fullName || `User ${u.id}`] as [string, string],
      ),
    );

    // Tính toán và format kết quả - merge dữ liệu từ contact và orders
    const users: TaskPerformanceUserDto[] = Array.from(allUserIds).map(
      (userId) => {
        const contact = contactMap.get(userId) || 0;
        const orderStats = orderStatsMap.get(userId) || {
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
        const newCustomerContact = newCustomerContactMap.get(userId) || 0;
        const newCustomerClosedOrders = orderStats.newCustomerClosedOrders;
        const newCustomerRevenue = orderStats.newCustomerRevenue;
        const newCustomerProductCount = newCustomerProductCountMap.get(userId) || 0;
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
        const oldCustomerContact = oldCustomerContactMap.get(userId) || 0;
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

        return {
          userId,
          fullName: userMap.get(userId) || `User ${userId}`,
          newCustomer,
          oldCustomer,
          totalRevenue,
        };
      },
    );

    // Sort users theo revenue descending
    users.sort((a, b) => b.totalRevenue.revenue - a.totalRevenue.revenue);

    return {
      range: {
        fromDate: formatDateToYMD(start),
        toDate: formatDateToYMD(end),
      },
      users,
    };
  }
}
