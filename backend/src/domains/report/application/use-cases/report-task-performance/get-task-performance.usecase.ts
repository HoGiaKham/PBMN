import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { convertLocalDateTimeToUtcIso } from "src/common/helper/timezone.helper";
import { TelesalesFlowAssignmentUserEntity } from "src/domains/telesale-flow/domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { IUserGroupRepository } from "src/domains/user-groups/domain/repositories/user-group.repository.interface";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { UserGroupRepositoryToken, UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { In, Repository, SelectQueryBuilder } from "typeorm";
import {
  TaskPerformanceDateFilterType,
  TaskPerformanceRequestDto,
  TaskPerformanceResponseDto,
  TaskPerformanceUserDto,
} from "../../dto/task-performance.dto";
import { buildDataSystemDateQuery } from "./queries/build-data-system-date-query";
import { buildHhArgizenQuery } from "./queries/build-hh-argizen-query";
import { buildSaleCloseDateQuery } from "./queries/build-sale-close-date-query";
import { buildSaleReceiveDateQuery } from "./queries/build-sale-receive-date-query";
import type { BuildQueryParams } from "./queries/build-standard-query";
import { buildStandardQuery } from "./queries/build-standard-query";

@Injectable()
export class GetTaskPerformanceUseCase {
  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly telesalesTaskRepo: Repository<TelesalesTaskEntity>,
    @Inject(UserGroupRepositoryToken)
    private readonly userGroupRepository: IUserGroupRepository,
    @InjectRepository(UserGroupMemberEntity)
    private readonly userGroupMemberRepo: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowAssignmentUserRepo: Repository<TelesalesFlowAssignmentUserEntity>,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) { }


  async execute(
    userId: string,
    payload: TaskPerformanceRequestDto,
    timezone: string,
  ): Promise<TaskPerformanceResponseDto> {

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

    let filterOrderStatus = "NOT IN ('new', 'cancelled')";
    if (payload.orderStatus === "all_no_cancelled") {
      filterOrderStatus = "NOT IN ('new', 'cancelled')";
    } else if (payload.orderStatus !== undefined && payload.orderStatus !== null) {
      filterOrderStatus = `IN ('${payload.orderStatus}')`;
    }

    // Xác định kiểu filter date, mặc định là STANDARD (1)
    const dateFilterType = payload.dateFilterType ?? TaskPerformanceDateFilterType.STANDARD;

    // Chuẩn bị params cho query builder
    const queryParams: BuildQueryParams = {
      fromDateUtc,
      toDateUtc,
      filterOrderStatus,
      listUserIdFilter,
      flowId: payload.flowId || null,
    };

    // Build raw SQL query theo kiểu filter
    let rawQuery: string;
    switch (dateFilterType) {
      case TaskPerformanceDateFilterType.STANDARD:
        rawQuery = buildStandardQuery(queryParams);
        break;
      case TaskPerformanceDateFilterType.DATA_SYSTEM_DATE:
        rawQuery = buildDataSystemDateQuery(queryParams);
        break;
      case TaskPerformanceDateFilterType.SALE_CLOSE_DATE:
        rawQuery = buildSaleCloseDateQuery(queryParams);
        break;
      case TaskPerformanceDateFilterType.SALE_RECEIVE_DATE:
        rawQuery = buildSaleReceiveDateQuery(queryParams);
        break;
      case TaskPerformanceDateFilterType.HH_ARGIZEN:
        rawQuery = buildHhArgizenQuery(queryParams);
        break;
      default:
        rawQuery = buildStandardQuery(queryParams);
    }

    // console.log(rawQuery);
    /**
     * Type cho raw query result - mỗi cột từ SELECT statement
     * PostgreSQL query trả về các giá trị dạng string hoặc number
     */
    interface RawQueryResult {
      sort_key: string | number; // Sort key để phân biệt row tổng (0) và row user (1)
      assigned_user_id: string | null; // ID của user được assign task, null nếu là row tổng
      full_name: string | null; // Tên đầy đủ của user, 'TỔNG' nếu là row tổng
      group_type: string | null; // Loại group mà user tham gia (join bởi dấu phẩy)
      new_contact_count: string | number; // Số contact khách hàng mới
      new_order_count: string | number; // Số đơn chốt khách hàng mới
      new_closing_rate: string | number | null; // Tỉ lệ chốt đơn khách hàng mới
      old_contact_count: string | number; // Số contact khách hàng cũ sau khi trừ followup
      old_order_count: string | number; // Số đơn chốt khách hàng cũ
      old_closing_rate: string | number | null; // Tỉ lệ chốt đơn khách hàng cũ
      total_revenue: string | number; // Tổng doanh thu
      new_revenue: string | number; // Doanh thu khách hàng mới
      old_revenue: string | number; // Doanh thu khách hàng cũ
      total_product_quantity: string | number; // Tổng số sản phẩm
      new_product_quantity: string | number; // Số sản phẩm khách hàng mới
      old_product_quantity: string | number; // Số sản phẩm khách hàng cũ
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


  /**
   * Lấy danh sách user_id từ flow bằng JOIN query
   */
  async getFlowUserIds(flowId: string): Promise<string[]> {
    const result = await this.flowAssignmentUserRepo
      .createQueryBuilder("fau")
      .select("DISTINCT fau.user_id", "userId")
      .where("fau.flow_id = :flowId", { flowId })
      .andWhere("fau.is_enabled = :isEnabled", { isEnabled: true })
      .getRawMany<{ userId: string }>();

    return result.map((r) => r.userId);
  }

  /**
   * list of users for the team leader
   * Kiểm tra user có phải là leader, nếu có thì return list user id trong nhóm
   * Nếu có flowId, chỉ lấy những user được thêm vào flow đó
   * */
  async getListUserId(userId: string, flowId?: string | null): Promise<string[]> {
    // Query builder với JOIN để lấy user_id trực tiếp
    let query: SelectQueryBuilder<UserGroupMemberEntity>;

    // Nếu có flowId, JOIN với flow_assignment_user để filter
    if (flowId) {
      query = this.userGroupMemberRepo
        .createQueryBuilder("ugm")
        .innerJoin(
          "telesales_flow_assignment_user",
          "fau",
          "fau.user_id = ugm.user_id AND fau.flow_id = :flowId AND fau.is_enabled = :isEnabled",
          { flowId, isEnabled: true }
        )
        .select("DISTINCT ugm.user_id", "userId");
    } else {
      query = this.userGroupMemberRepo
        .createQueryBuilder("ugm")
        .select("DISTINCT ugm.user_id", "userId");
    }

    // Kiểm tra user có phải là leader không
    const leaderMemberships = await this.userGroupMemberRepo.find({
      where: {
        userId,
        role: In([UserGroupRole.LEAD]),
      },
      select: ["groupId"],
    });

    // Nếu không phải leader ở bất kỳ group nào
    if (leaderMemberships.length === 0) {
      // Nếu có flowId, kiểm tra user có trong flow không
      if (flowId) {
        const flowUserIds = await this.getFlowUserIds(flowId);
        return flowUserIds.includes(userId) ? [userId] : [];
      }
      return [userId];
    }

    // Lấy tất cả groupIds mà user là leader
    const leaderGroupIds = leaderMemberships.map((m) => m.groupId);

    // Thêm điều kiện filter theo groupIds của leader
    query.andWhere("ugm.group_id IN (:...groupIds)", { groupIds: leaderGroupIds });

    // Execute query và lấy kết quả
    const result = await query.getRawMany<{ userId: string }>();
    const userIds = result.map((r) => r.userId);

    // Nếu có flowId và không có user nào, return empty array
    if (flowId && userIds.length === 0) {
      return [];
    }

    return userIds;
  }
}
