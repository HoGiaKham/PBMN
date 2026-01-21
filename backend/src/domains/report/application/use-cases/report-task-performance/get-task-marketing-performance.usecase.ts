import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { convertLocalDateTimeToUtcIso } from "src/common/helper/timezone.helper";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { UserGroupRole, UserGroupType } from "src/shared/enums/user-group.enums";
import { UserGroupRepositoryToken, UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { Repository } from "typeorm";
import {
  TaskPerformanceRequestDto,
  TaskPerformanceResponseDto,
  TaskPerformanceUserDto,
} from "../../dto/task-performance.dto";
import { IUserGroupRepository } from "src/domains/user-groups/domain/repositories/user-group.repository.interface";

@Injectable()
export class GetTaskMarketingPerformanceUseCase {
  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly telesalesTaskRepo: Repository<TelesalesTaskEntity>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @Inject(UserGroupRepositoryToken)
    private readonly userGroupRepository: IUserGroupRepository,
    @InjectRepository(UserGroupMemberEntity)
    private readonly userGroupMemberRepo: Repository<UserGroupMemberEntity>,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) { }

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
    const { flowId } = payload;

    if (payload.fromDate > payload.toDate) {
      throw new BadRequestException("fromDate phải nhỏ hơn hoặc bằng toDate");
    }

    // Convert local datetime to UTC ISO string
    const fromDateUtc = convertLocalDateTimeToUtcIso(payload.fromDate, timezone);
    const toDateUtc = convertLocalDateTimeToUtcIso(payload.toDate, timezone);
    if (!fromDateUtc || !toDateUtc) {
      throw new BadRequestException("Invalid date format");
    }

    // Build WHERE clause cho user filter
    // Note: listUserIdFilter đã được validate từ database nên an toàn 
    const listUserIdFilter: string[] = await this.determine(payload, userId);
    const userIds = listUserIdFilter.map(id => `'${id.replace(/'/g, "''")}'`).join(",");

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

      -- Lấy dữ liệu user với group_type (đã filter theo userIds nếu có)
      user_with_group_type AS (
        SELECT
          u.id,
          u.full_name,
          COALESCE(
            STRING_AGG(DISTINCT ug.type::text, ',' ORDER BY ug.type::text),
            ''
          ) AS group_type
        FROM public.user u
          LEFT JOIN public.user_group_member ugm ON ugm.user_id = u.id
          LEFT JOIN public.user_group ug ON ug.id = ugm.group_id AND ug.is_active = true
        WHERE 1=1
          ${userIds ? `AND u.id IN (${userIds})` : ""}
        GROUP BY u.id, u.full_name
      ),

      -- Lấy dữ liệu user (bao gồm null user)
      user_with_null AS (
        SELECT
          id,
          full_name,
          group_type
        FROM user_with_group_type
      
        UNION ALL
      
        SELECT
          '00000000-0000-0000-0000-000000000000'::uuid AS id,
          NULL AS full_name,
          '' AS group_type
      ),

      -- Lấy tổng số liên hệ mới/cũ
      contact_stat AS (
        SELECT 
          COALESCE(a.ads_user_id, '00000000-0000-0000-0000-000000000000'::uuid) AS ads_user_id,
          COUNT(*) AS all_contact,
          COUNT(*) FILTER (WHERE a.is_old_customer)  AS old_contact_count,
          COUNT(*) FILTER (WHERE NOT a.is_old_customer) AS new_contact_count
        FROM public.telesales_task a
          CROSS JOIN params p
          INNER JOIN user_with_null u ON u.id = COALESCE(a.ads_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
        WHERE a.created_at >= p.start_time
          AND a.created_at <  p.end_time
          ${flowId ? `AND a.flow_id = '${flowId}'` : ""}
        GROUP BY COALESCE(a.ads_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
      ),
      -- Lấy tổng số khách hàng cũ (khách hàng cũ đã từng mua hàng)
      contact_stat_old AS (
        SELECT
          COALESCE(a.ads_user_id, '00000000-0000-0000-0000-000000000000'::uuid) AS ads_user_id,
          COUNT(*) AS followup_count
        FROM public.telesales_task a
          JOIN public.telesales_task b
            ON (a.metadata::json ->> 'sourceTaskId')::uuid = b.id
          CROSS JOIN params p
          INNER JOIN user_with_null u ON u.id = COALESCE(a.ads_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
        WHERE a.metadata::json ->> 'sourceTaskId' IS NOT NULL
          AND a.assigned_user_id = b.assigned_user_id
          AND a.created_at >= p.start_time
          AND a.created_at <  p.end_time
          AND date_trunc('month', a.created_at) = date_trunc('month', b.created_at)
          AND EXISTS (
            SELECT 1
            FROM public.orders o
            WHERE o.id = b.order_id
              AND o.order_status = 'delivered'
          )
          ${flowId ? `AND a.flow_id = '${flowId}'` : ""}
        GROUP BY COALESCE(a.ads_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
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

      -- Lấy dữ liệu đơn hàng theo ads_user_id
      order_stat AS (
        SELECT
          b.id AS order_id,
          COALESCE(a.ads_user_id, '00000000-0000-0000-0000-000000000000'::uuid) AS ads_user_id,
          a.is_old_customer,
          b.total_amount
        FROM public.telesales_task a
          JOIN public.orders b ON a.order_id = b.id
          CROSS JOIN params p
          INNER JOIN user_with_null u ON u.id = COALESCE(a.ads_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
        WHERE b.created_at >= p.start_time
          AND b.created_at <  p.end_time
          AND b.order_status ${filterOrderStatus}
          ${flowId ? `AND a.flow_id = '${flowId}'` : ""}
      ),

      -- Lấy dữ liệu đơn hàng theo nhân viên
      user_order_stat AS (
        SELECT
          COALESCE(o.ads_user_id, '00000000-0000-0000-0000-000000000000'::uuid) AS ads_user_id,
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

      -- Lấy dữ liệu của từng nhân viên
      user_stat as (
        SELECT
          1 AS sort_key,
          CASE
            WHEN u.id = '00000000-0000-0000-0000-000000000000'::uuid
              THEN NULL
            ELSE u.id
          END AS assigned_user_id,
          u.full_name,
          u.group_type,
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
          COALESCE(b.old_product_quantity, 0) AS old_product_quantity,
          (
            COALESCE(a.new_contact_count, 0)
            + COALESCE(a.old_contact_count, 0)
            + COALESCE(b.new_order_count, 0)
            + COALESCE(b.old_order_count, 0)
            + COALESCE(b.total_revenue, 0)
          ) AS has_data,

          CASE
            WHEN u.id = '00000000-0000-0000-0000-000000000000'::uuid THEN 0
            ELSE 1
          END AS user_sort_key
        FROM user_with_null u
          LEFT JOIN contact_stat a ON a.ads_user_id = u.id
          LEFT JOIN contact_stat_old a1 ON a1.ads_user_id = u.id
          LEFT JOIN user_order_stat b ON b.ads_user_id = u.id
        WHERE 1=1
      ),
      
      -- Lấy tổng dữ liệu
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
        FROM user_with_null u
          LEFT JOIN contact_stat a ON a.ads_user_id = u.id
          LEFT JOIN contact_stat_old a1 ON a1.ads_user_id = u.id
          LEFT JOIN user_order_stat b ON b.ads_user_id = u.id
        WHERE 1=1
          ${userIds ? `AND u.id IN (${userIds})` : ""}
      )
      SELECT *
      FROM (
        SELECT
          1 AS sort_key,
          assigned_user_id,
          full_name,
          group_type,
          new_contact_count,
          new_order_count,
          new_closing_rate,
          old_contact_count,
          old_order_count,
          old_closing_rate,
          total_revenue,
          new_revenue,
          old_revenue,
          total_product_quantity,
          new_product_quantity,
          old_product_quantity,
          user_sort_key
        FROM  user_stat u
        WHERE has_data > 0
          ${userIds ? `AND u.assigned_user_id IN (${userIds})` : ""}
      
        UNION ALL

        SELECT
          0,
          NULL,
          'TỔNG',
          NULL AS group_type,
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
          old_product_quantity,
          0 AS user_sort_key
        FROM total_stat
      ) t
      ORDER BY sort_key, user_sort_key, total_revenue DESC
    `;
    
    // console.log(rawQuery);

    /**
     * Type cho raw query result - mỗi cột từ SELECT statement
     * PostgreSQL query trả về các giá trị dạng string hoặc number
     */
    interface RawQueryResult {
      sort_key: string | number;
      assigned_user_id: string | null;
      full_name: string | null;
      group_type: string | null;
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

    // Tách dòng đầu tiên (sort_key = 0) làm totalData, các dòng còn lại làm data
    const [totalRow, ...userRows] = rawResults;

    // Map totalData từ dòng đầu tiên
    const totalData = totalRow && totalRow.sort_key === 0 ? {
      assignedUserId: totalRow.assigned_user_id || "TOTAL",
      fullName: totalRow.full_name || "TỔNG",
      groupType: null,
      newContact: parseInt(String(totalRow.new_contact_count || "0"), 10),
      newOrder: parseInt(String(totalRow.new_order_count || "0"), 10),
      newClosingRate: totalRow.new_closing_rate != null ? parseFloat(String(totalRow.new_closing_rate)) * 100 : 0,
      oldContact: parseInt(String(totalRow.old_contact_count || "0"), 10),
      oldOrder: parseInt(String(totalRow.old_order_count || "0"), 10),
      oldClosingRate: totalRow.old_closing_rate != null ? parseFloat(String(totalRow.old_closing_rate)) * 100 : 0,
      totalRevenue: parseFloat(String(totalRow.total_revenue || "0")),
      newRevenue: parseFloat(String(totalRow.new_revenue || "0")),
      oldRevenue: parseFloat(String(totalRow.old_revenue || "0")),
      totalProductQuantity: parseInt(String(totalRow.total_product_quantity || "0"), 10),
      newProductQuantity: parseInt(String(totalRow.new_product_quantity || "0"), 10),
      oldProductQuantity: parseInt(String(totalRow.old_product_quantity || "0"), 10),
    } : null;

    // Map data từ các dòng còn lại
    const data: TaskPerformanceUserDto[] = userRows.map((row: RawQueryResult) => ({
      assignedUserId: row.assigned_user_id || null,
      fullName: row.full_name || null,
      groupType: row.group_type || null,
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
      data,
      totalData,
    };
  }

  private async determine(payload: TaskPerformanceRequestDto, userId: string): Promise<string[]> {
    const { groupId: payloadGroupId, userId: payloadUserId } = payload;

    // Logic: Nếu có userId thì dùng trực tiếp, bỏ qua groupId
    // Nếu có groupId (và không có userId) thì lấy danh sách userIds từ group
    if (payloadUserId) {
      // Nếu có userId, chỉ dùng userId đó
      return [payloadUserId];
    }

    if (payloadGroupId) {
      // Nếu có groupId, lấy tất cả userIds từ group
      return await this.userGroupRepository.getMemberUserIdsByGroupId(payloadGroupId);
    }

    // Nếu pass điều kiện trên thì user đang không filter
    const hasPermission = await this.userRepository.hasPermission(userId, PERMISSIONS.ADMIN_SYSTEM);

    if (hasPermission) {
      return [];
    }

    // Sử dụng repository method để lấy member userIds
    return await this.userGroupRepository.getMemberUserIdsForUser(userId);
  }
}
