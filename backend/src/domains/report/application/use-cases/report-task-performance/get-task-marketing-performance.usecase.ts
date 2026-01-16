import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { convertLocalDateTimeToUtcIso } from "src/common/helper/timezone.helper";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { UserGroupRole, UserGroupType } from "src/shared/enums/user-group.enums";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { Repository } from "typeorm";
import {
  TaskPerformanceRequestDto,
  TaskPerformanceResponseDto,
  TaskPerformanceUserDto,
} from "../../dto/task-performance.dto";

@Injectable()
export class GetTaskMarketingPerformanceUseCase {
  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly telesalesTaskRepo: Repository<TelesalesTaskEntity>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly userGroupMemberRepo: Repository<UserGroupMemberEntity>,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * list of users for the team leader
   * Kiểm tra user có phải là leader, nếu có thì return list user id trong nhóm
   * Chỉ lấy các groups có type là DIGITAL_MARKETING
   * */
  async getListUserId(userId: string): Promise<string[]> {
    // Lấy tất cả groups có type DIGITAL_MARKETING mà user là leader
    const leaderMemberships = await this.userGroupMemberRepo
      .createQueryBuilder("member")
      .leftJoin("member.group", "group")
      .where("member.userId = :userId", { userId })
      .andWhere("member.role = :role", { role: UserGroupRole.LEAD })
      .andWhere("group.type = :type", { type: UserGroupType.DIGITAL_MARKETING })
      .select("member.groupId", "groupId")
      .getRawMany<{ groupId: string }>();

    // Nếu không phải leader ở bất kỳ group digital_marketing nào, chỉ return userId của chính họ
    if (leaderMemberships.length === 0) {
      return [userId];
    }

    // Lấy tất cả groupIds mà user là leader (chỉ digital_marketing groups)
    const leaderGroupIds = leaderMemberships.map((m) => m.groupId);

    // Lấy tất cả members trong các groups đó (chỉ digital_marketing groups)
    const groupMembers = await this.userGroupMemberRepo
      .createQueryBuilder("member")
      .leftJoin("member.group", "group")
      .where("member.groupId IN (:...groupIds)", { groupIds: leaderGroupIds })
      .andWhere("group.type = :type", { type: UserGroupType.DIGITAL_MARKETING })
      .select("member.userId", "userId")
      .getRawMany<{ userId: string }>();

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
    if (payload.fromDate > payload.toDate) {
      throw new BadRequestException("fromDate phải nhỏ hơn hoặc bằng toDate");
    }

    // Build WHERE clause cho user filter
    // Note: listUserIdFilter đã được validate từ database nên an toàn
    // Marketing usecase sử dụng ads_user_id thay vì assigned_user_id
    let userFilterClause = "";
    if (listUserIdFilter.length > 0) {
      // Escape UUIDs (they're already validated from DB)
      const userIds = listUserIdFilter.map(id => `'${id.replace(/'/g, "''")}'`).join(",");
      userFilterClause = `AND a.ads_user_id IN (${userIds})`;
    }

    // Convert local datetime to UTC ISO string
    const fromDateUtc = convertLocalDateTimeToUtcIso(payload.fromDate, timezone);
    const toDateUtc = convertLocalDateTimeToUtcIso(payload.toDate, timezone);
    if (!fromDateUtc || !toDateUtc) {
      throw new BadRequestException("Invalid date format");
    }

    let filterOrderStatus = "NOT IN ('new', 'cancelled')";
    if (payload.orderStatus === "all_no_cancelled") {
      filterOrderStatus = "NOT IN ('new', 'cancelled')";
    } else if (payload.orderStatus !== undefined && payload.orderStatus !== null) {
      filterOrderStatus = `IN ('${payload.orderStatus}')`;
    }

    // Build raw SQL query - giữ nguyên cấu trúc query gốc, chỉ thêm filter group ở final SELECT
    const rawQuery = `
      WITH params AS ( 
        SELECT
          TIMESTAMP '${fromDateUtc}' AS start_time,
          TIMESTAMP '${toDateUtc}' AS end_time
      ),
      contact_stat AS (
        SELECT
          a.ads_user_id,
          COUNT(*) AS all_contact,
          COUNT(*) FILTER (WHERE a.is_old_customer)  AS old_contact_count,
          COUNT(*) FILTER (WHERE NOT a.is_old_customer) AS new_contact_count
        FROM public.telesales_task a
        CROSS JOIN params p
        WHERE a.created_at >= p.start_time
          AND a.created_at <  p.end_time
          ${userFilterClause}
        GROUP BY a.ads_user_id
      ),
      contact_stat_old AS (
        SELECT
          a.ads_user_id,
          COUNT(*) AS followup_count
        FROM public.telesales_task a
        JOIN public.telesales_task b
          ON (a.metadata::json ->> 'sourceTaskId')::uuid = b.id
        CROSS JOIN params p
        WHERE a.metadata::json ->> 'sourceTaskId' IS NOT NULL
          AND a.ads_user_id = b.ads_user_id
          AND a.created_at >= p.start_time
          AND a.created_at <  p.end_time
          AND date_trunc('month', a.created_at) = date_trunc('month', b.created_at)
          AND EXISTS (
            SELECT 1
            FROM public.orders o
            WHERE o.id = b.order_id
              AND o.order_status = 'delivered'
          )
        GROUP BY a.ads_user_id
      ),
      order_item_stat AS (
        SELECT
          b.id AS order_id,
          COALESCE(SUM(oi.quantity), 0) AS total_product_quantity
        FROM public.orders b
        JOIN public.order_items oi ON oi.order_id = b.id
        CROSS JOIN params p
        WHERE b.created_at >= p.start_time
          AND b.created_at <  p.end_time
          AND b.order_status ${filterOrderStatus}
        GROUP BY b.id
      ),
      order_stat AS (
        SELECT
          b.id AS order_id,
          a.ads_user_id,
          a.is_old_customer,
          b.total_amount
        FROM public.telesales_task a
        JOIN public.orders b ON a.order_id = b.id
        CROSS JOIN params p
        WHERE b.created_at >= p.start_time
          AND b.created_at <  p.end_time
          AND b.order_status ${filterOrderStatus}
      ),
      user_order_stat AS (
        SELECT
          o.ads_user_id,
          COUNT(*) AS all_order,
          COUNT(*) FILTER (WHERE o.is_old_customer) AS old_order_count,
          SUM(o.total_amount) FILTER (WHERE o.is_old_customer) AS old_revenue,
          COUNT(*) FILTER (WHERE NOT o.is_old_customer) AS new_order_count,
          SUM(o.total_amount) FILTER (WHERE NOT o.is_old_customer) AS new_revenue,
          SUM(o.total_amount) AS total_revenue,
          SUM(oi.total_product_quantity) AS total_product_quantity,
          SUM(oi.total_product_quantity) FILTER (WHERE NOT o.is_old_customer) AS new_product_quantity,
          SUM(oi.total_product_quantity) FILTER (WHERE o.is_old_customer) AS old_product_quantity
        FROM order_stat o
        LEFT JOIN order_item_stat oi ON oi.order_id = o.order_id
        GROUP BY o.ads_user_id
      ),
      total_stat AS (
        SELECT
          SUM(COALESCE(a.new_contact_count, 0)) AS total_new_contact_count,
          SUM(COALESCE(a.old_contact_count, 0) - COALESCE(a1.followup_count, 0)) AS total_old_contact_count,
          SUM(COALESCE(b.new_order_count, 0)) AS total_new_order_count,
          SUM(COALESCE(b.old_order_count, 0)) AS total_old_order_count,
          SUM(COALESCE(b.total_revenue, 0)) AS total_revenue,
          SUM(COALESCE(b.new_revenue, 0)) AS total_new_revenue,
          SUM(COALESCE(b.old_revenue, 0)) AS total_old_revenue,
          SUM(COALESCE(b.total_product_quantity, 0)) AS total_product_quantity,
          SUM(COALESCE(b.new_product_quantity, 0)) AS new_product_quantity,
          SUM(COALESCE(b.old_product_quantity, 0)) AS old_product_quantity
        FROM public.user u
        LEFT JOIN contact_stat a ON a.ads_user_id = u.id
        LEFT JOIN contact_stat_old a1 ON a1.ads_user_id = u.id
        LEFT JOIN user_order_stat b ON b.ads_user_id = u.id
        WHERE u.is_active = true ${userFilterClause}
      )
      SELECT *
      FROM (
        SELECT
          1 AS sort_key,
          u.id AS assigned_user_id,
          u.full_name, 
          COALESCE(a.new_contact_count, 0) AS new_contact_count,
          COALESCE(b.new_order_count, 0) AS new_order_count,
          COALESCE(b.new_order_count, 0) * 1.0
            / COALESCE(NULLIF(a.new_contact_count, 0), 1) AS new_closing_rate,
          COALESCE(a.old_contact_count, 0) - COALESCE(a1.followup_count, 0) AS old_contact_count,
          COALESCE(b.old_order_count, 0) AS old_order_count,
          COALESCE(b.old_order_count, 0) * 1.0
            / COALESCE(NULLIF(COALESCE(a.old_contact_count, 0) - COALESCE(a1.followup_count, 0), 0), 1) AS old_closing_rate,
          COALESCE(b.total_revenue, 0) AS total_revenue,
          COALESCE(b.new_revenue, 0) AS new_revenue,
          COALESCE(b.old_revenue, 0) AS old_revenue,
          COALESCE(b.total_product_quantity, 0) AS total_product_quantity,
          COALESCE(b.new_product_quantity, 0) AS new_product_quantity,
          COALESCE(b.old_product_quantity, 0) AS old_product_quantity
        FROM public.user u
        LEFT JOIN contact_stat a ON a.ads_user_id = u.id
        LEFT JOIN contact_stat_old a1 ON a1.ads_user_id = u.id
        LEFT JOIN user_order_stat b ON b.ads_user_id = u.id
        WHERE u.is_active = true ${userFilterClause}
           
        UNION ALL

        SELECT
          0,
          NULL,
          'TỔNG', 
          total_new_contact_count,
          total_new_order_count,
          total_new_order_count * 1.0 / NULLIF(total_new_contact_count, 0),
          total_old_contact_count,
          total_old_order_count,
          total_old_order_count * 1.0 / NULLIF(total_old_contact_count, 0),
          total_revenue,
          total_new_revenue,
          total_old_revenue,
          total_product_quantity,
          new_product_quantity,
          old_product_quantity
        FROM total_stat
      ) t
      ORDER BY sort_key, total_revenue DESC
    `;

    /**
     * Type cho raw query result - mỗi cột từ SELECT statement
     * PostgreSQL query trả về các giá trị dạng string hoặc number
     */
    interface RawQueryResult {
      assigned_user_id: string | null;
      full_name: string | null;
      new_contact_count: string | number;
      new_order_count: string | number;
      new_closing_rate: string | number | null;
      old_contact_count: string | number;
      old_order_count: string | number;
      old_closing_rate: string | number | null;
      total_revenue: string | number;
      new_revenue: string | number;
      old_revenue: string | number;
      total_product_quantity: string | number;
      new_product_quantity: string | number;
      old_product_quantity: string | number;
    }

    // Execute raw query
    const rawResults = await this.telesalesTaskRepo.query(rawQuery);

    // Map results to DTO - handle tất cả null thành 0
    // Lọc bỏ total row (sort_key = 0) và các row không có assigned_user_id
    const userResults: TaskPerformanceUserDto[] = rawResults 
      .map((row: RawQueryResult) => ({
        assignedUserId: row.assigned_user_id || "TOTAL",
        fullName: row.full_name || `User ${row.assigned_user_id}`,
        newContact: parseInt(String(row.new_contact_count || "0"), 10),
        newOrder: parseInt(String(row.new_order_count || "0"), 10),
        newClosingRate: row.new_closing_rate != null ? parseFloat(String(row.new_closing_rate)) * 100 : 0,
        oldContact: parseInt(String(row.old_contact_count || "0"), 10),
        oldOrder: parseInt(String(row.old_order_count || "0"), 10),
        oldClosingRate: row.old_closing_rate != null ? parseFloat(String(row.old_closing_rate)) * 100 : 0,
        totalRevenue: parseFloat(String(row.total_revenue || "0")),
        newRevenue: parseFloat(String(row.new_revenue || "0")),
        oldRevenue: parseFloat(String(row.old_revenue || "0")),
        totalProductQuantity: parseInt(String(row.total_product_quantity || "0"), 10),
        newProductQuantity: parseInt(String(row.new_product_quantity || "0"), 10),
        oldProductQuantity: parseInt(String(row.old_product_quantity || "0"), 10),
      }));

    return {
      range: {
        fromDate: payload.fromDate,
        toDate: payload.toDate,
      },
      users: userResults,
    };
  }
}
