import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ReportAdSpend } from "../../../domain/entities/report-ad-spend.entity";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { AdSpendReportRequestDto } from "../../dto/ad-spend-report.dto";
import { DailyRevenueResponseDto } from "../../dto/daily-revenue.dto";
import { ReportHelperService } from "./report-helper.service";
import { convertLocalDateTimeToUtcIso } from "src/common/helper/timezone.helper";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { IUserGroupRepository } from "src/domains/user-groups/domain/repositories/user-group.repository.interface";
import { UserGroupRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class GetDailyRevenueReportUseCase {
  constructor(
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
    @InjectRepository(TelesalesTaskEntity)
    private readonly telesalesTaskRepo: Repository<TelesalesTaskEntity>,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
    @Inject(UserGroupRepositoryToken)
    private readonly userGroupRepository: IUserGroupRepository,
    private readonly reportHelperService: ReportHelperService,
  ) { }

  async execute(
    payload: AdSpendReportRequestDto,
    userId: string,
    timezone: string,
  ): Promise<DailyRevenueResponseDto> {
    const { flowId } = payload;
    const { range, dateList } = this.reportHelperService.buildDateRange(payload);

    if (dateList.length === 0) {
      return {
        range,
        data: [],
        totalData: null,
      };
    }

    const userIds = await this.determine(payload, userId);
    const taxRate = 1.1;
    const fromDateUtc = convertLocalDateTimeToUtcIso(range.fromDate, timezone);
    const toDateUtc = convertLocalDateTimeToUtcIso(range.toDate, timezone);
    const fromDate = this.toDateOnly(range.fromDate); // '2026-01-01'
    const toDate = this.toDateOnly(range.toDate);   // '2026-02-01'

    // Build userIds string nếu có userIds để filter
    const userIdsStr = userIds.length > 0 ? userIds.map((id) => `'${id.replace(/'/g, "''")}'`).join(",") : "";

    const combinedQuery = `
      WITH ad_spend_daily AS (
        SELECT
          DATE(date_start) AS created_date,
          COALESCE(SUM(spend), 0) AS spend,
          COALESCE(SUM(messaging), 0) AS messaging,
          COALESCE(SUM(initiate_checkout), 0) AS initiate_checkout,
          COALESCE(SUM(purchase), 0) AS purchase
        FROM public.report_ad_spend ras
        WHERE date_start >= '${fromDate}' AND date_start < '${toDate}'
          ${this.buildFilterClause(userIds.length > 0, `AND EXISTS (SELECT 1 FROM public.account_ad_channel ac WHERE ac.ad_channel_id = ras.ad_channel_id AND ac.user_id IN (${userIdsStr}) AND ac.roles @> '["cost_owner"]'::jsonb)`)}
        GROUP BY DATE(date_start)
      ),
      order_base AS (
        SELECT
          o.id,
          (o.created_at AT TIME ZONE '${timezone}')::date AS created_date,
          o.total_amount,
          t.is_old_customer
        FROM public.orders o
        LEFT JOIN public.telesales_task t ON t.order_id = o.id
        WHERE o.created_at >= '${fromDateUtc}' AND o.created_at < '${toDateUtc}'
          AND o.order_status NOT IN ('new', 'cancelled')
          ${flowId ? `AND t.flow_id = '${flowId}'` : ""}
          ${this.buildFilterClause(userIds.length > 0, `AND t.ads_user_id IN (${userIdsStr})`)}
        GROUP BY o.id, DATE(o.created_at), o.total_amount, t.is_old_customer
      ),
      telesales_base AS (
        SELECT
          id,
          (t.created_at AT TIME ZONE '${timezone}')::date AS created_date,
          is_old_customer
        FROM public.telesales_task t
        WHERE created_at >= '${fromDateUtc}' AND created_at < '${toDateUtc}'
          ${flowId ? `AND t.flow_id = '${flowId}'` : ""}
          ${this.buildFilterClause(userIds.length > 0, `AND t.ads_user_id IN (${userIdsStr})`)}
      ),
      order_daily AS (
        SELECT
          created_date,
          COUNT(*) FILTER (WHERE NOT is_old_customer) AS new_order_count,
          COUNT(*) FILTER (WHERE is_old_customer) AS old_order_count,
          SUM(total_amount) FILTER (WHERE NOT is_old_customer) AS new_revenue,
          SUM(total_amount) FILTER (WHERE is_old_customer) AS old_revenue,
          SUM(total_amount) AS total_revenue
        FROM order_base
        GROUP BY created_date
      ),
      telesales_daily AS (
        SELECT
          created_date,
          COUNT(*) FILTER (WHERE NOT is_old_customer) AS new_contact_count,
          COUNT(*) FILTER (WHERE is_old_customer) AS old_contact_count
        FROM telesales_base
        GROUP BY created_date
      ),
      daily_data AS (
        SELECT
          COALESCE(t.created_date, o.created_date, a.created_date) AS created_date,
          (COALESCE(a.spend, 0) * ${taxRate}) AS spend,
          COALESCE(a.messaging, 0) AS messaging,
          COALESCE(a.initiate_checkout, 0) AS initiate_checkout,
          COALESCE(a.purchase, 0) AS purchase,
          COALESCE(t.new_contact_count, 0) AS new_contact_count,
          COALESCE(t.old_contact_count, 0) AS old_contact_count,
          COALESCE(o.new_order_count, 0) AS new_order_count,
          COALESCE(o.old_order_count, 0) AS old_order_count,
          COALESCE(o.new_revenue, 0) AS new_revenue,
          COALESCE(o.old_revenue, 0) AS old_revenue,
          COALESCE(o.total_revenue, 0) AS total_revenue
        FROM telesales_daily t
        FULL OUTER JOIN order_daily o
          ON t.created_date = o.created_date
        FULL OUTER JOIN ad_spend_daily a
          ON COALESCE(t.created_date, o.created_date) = a.created_date
        WHERE COALESCE(t.created_date, o.created_date, a.created_date) IS NOT NULL
      ),
      total_data AS (
        SELECT
          NULL::date AS created_date,
          (SUM(spend) * ${taxRate}) AS spend,
          SUM(messaging) AS messaging,
          SUM(initiate_checkout) AS initiate_checkout,
          SUM(purchase) AS purchase,
          SUM(new_contact_count) AS new_contact_count,
          SUM(old_contact_count) AS old_contact_count,
          SUM(new_order_count) AS new_order_count,
          SUM(old_order_count) AS old_order_count,
          SUM(new_revenue) AS new_revenue,
          SUM(old_revenue) AS old_revenue,
          SUM(total_revenue) AS total_revenue
        FROM daily_data
      )
      SELECT *
      FROM (
        SELECT
          0 AS sort_order,
          'TOTAL' AS row_type,
          *
        FROM total_data

        UNION ALL

        SELECT
          1 AS sort_order,
          'DAILY' AS row_type,
          *
        FROM daily_data
      ) x
      ORDER BY sort_order, created_date ASC;
    `;

    interface CombinedResult {
      created_date: string;
      spend: string | number;
      messaging: string | number;
      initiate_checkout: string | number;
      purchase: string | number;
      new_contact_count: string | number;
      old_contact_count: string | number;
      new_order_count: string | number;
      old_order_count: string | number;
      new_revenue: string | number;
      old_revenue: string | number;
      total_revenue: string | number;
    }

    const combinedResults: CombinedResult[] = await this.telesalesTaskRepo.query(
      combinedQuery,
    );

    const [totalRow, ...dailyRows] = combinedResults;

    const total = totalRow ? {
      date: null,
      spend: Number(totalRow.spend) || 0,
      messaging: Number(totalRow.messaging) || 0,
      initiateCheckout: Number(totalRow.initiate_checkout) || 0,
      purchase: Number(totalRow.purchase) || 0,

      newContactCount: Number(totalRow.new_contact_count) || 0,
      oldContactCount: Number(totalRow.old_contact_count) || 0,

      newOrderCount: Number(totalRow.new_order_count) || 0,
      oldOrderCount: Number(totalRow.old_order_count) || 0,

      newRevenue: Number(totalRow.new_revenue) || 0,
      oldRevenue: Number(totalRow.old_revenue) || 0,
      totalRevenue: Number(totalRow.total_revenue) || 0,
    } : null;

    const data = dailyRows.map((row) => ({
      date: row.created_date,

      spend: Number(row.spend) || 0,
      messaging: Number(row.messaging) || 0,
      initiateCheckout: Number(row.initiate_checkout) || 0,
      purchase: Number(row.purchase) || 0,

      newContactCount: Number(row.new_contact_count) || 0,
      oldContactCount: Number(row.old_contact_count) || 0,

      newOrderCount: Number(row.new_order_count) || 0,
      oldOrderCount: Number(row.old_order_count) || 0,

      newRevenue: Number(row.new_revenue) || 0,
      oldRevenue: Number(row.old_revenue) || 0,
      totalRevenue: Number(row.total_revenue) || 0,
    }));

    return {
      range,
      data,
      totalData: total
    };
  }

  private buildFilterClause(condition: boolean, result: string, defaultValue: string = ""): string {
    return condition ? result : defaultValue;
  }

  private async determine(payload: AdSpendReportRequestDto, userId: string): Promise<string[]> {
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


  private toDateOnly(dateTime: string): string {
    return dateTime.split('T')[0];
  }
}
