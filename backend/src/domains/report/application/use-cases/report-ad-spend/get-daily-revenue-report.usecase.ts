import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ReportAdSpend } from "../../../domain/entities/report-ad-spend.entity";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { AdSpendReportRequestDto } from "../../dto/ad-spend-report.dto";
import { DailyRevenueResponseDto } from "../../dto/daily-revenue.dto";
import { ReportHelperService } from "./report-helper.service";
import { convertLocalDateTimeToUtcIso } from "src/common/helper/timezone.helper";

@Injectable()
export class GetDailyRevenueReportUseCase {
  constructor(
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
    @InjectRepository(TelesalesTaskEntity)
    private readonly telesalesTaskRepo: Repository<TelesalesTaskEntity>,
    private readonly reportHelperService: ReportHelperService,
  ) { }

  async execute(
    payload: AdSpendReportRequestDto,
    timezone: string,
  ): Promise<DailyRevenueResponseDto> {
    const { range, dateList } = this.reportHelperService.buildDateRange(payload);

    if (dateList.length === 0) {
      return {
        range,
        data: [],
      };
    }

    // Query tổng hợp tất cả dữ liệu trong một CTE query
    // const userIdsFilterClause = payload.userIds && payload.userIds.length > 0
    //   ? `AND t.assigned_user_id IN (${payload.userIds.map(id => `'${id.replace(/'/g, "''")}'`).join(",")})`
    //   : "";
    // const telesalesUserFilterClause = payload.userIds && payload.userIds.length > 0
    //   ? `AND assigned_user_id IN (${payload.userIds.map(id => `'${id.replace(/'/g, "''")}'`).join(",")})`
    //   : "";

    // // Filter theo flowId nếu có
    // const flowIdFilterClause = payload.flowId
    //   ? `AND t.flow_id = '${payload.flowId.replace(/'/g, "''")}'`
    //   : "";
    // const telesalesFlowIdFilterClause = payload.flowId
    //   ? `AND flow_id = '${payload.flowId.replace(/'/g, "''")}'`
    //   : "";
    function toDateOnly(dateTime: string): string {
      return dateTime.split('T')[0];
    }

    const fromDateUtc = convertLocalDateTimeToUtcIso(range.fromDate, timezone);
    const toDateUtc = convertLocalDateTimeToUtcIso(range.toDate, timezone);
    const fromDate = toDateOnly(range.fromDate); // '2026-01-01'
    const toDate = toDateOnly(range.toDate);   // '2026-02-01'
    
    const combinedQuery = `
      WITH ad_spend_daily AS (
        SELECT
          DATE(date_start) AS created_date,
          COALESCE(SUM(spend), 0) AS spend,
          COALESCE(SUM(messaging), 0) AS messaging,
          COALESCE(SUM(initiate_checkout), 0) AS initiate_checkout,
          COALESCE(SUM(purchase), 0) AS purchase
        FROM public.report_ad_spend
        WHERE date_start >= '${fromDate}'
          AND date_start < '${toDate}'
        GROUP BY DATE(date_start)
      ),
      order_base AS (
        SELECT
          o.id,
          -- DATE(o.created_at) AS created_date,
          (o.created_at AT TIME ZONE '${timezone}')::date AS created_date,
          o.total_amount,
          t.is_old_customer
        FROM public.orders o
        LEFT JOIN public.telesales_task t ON t.order_id = o.id
        WHERE o.created_at >= '${fromDateUtc}' AND o.created_at < '${toDateUtc}'
          AND o.order_status NOT IN ('new', 'cancelled')
        GROUP BY o.id, DATE(o.created_at), o.total_amount, t.is_old_customer
      ),
      telesales_base AS (
        SELECT
          id,
          -- DATE(created_at) AS created_date,
          (t.created_at AT TIME ZONE '${timezone}')::date AS created_date,
          is_old_customer
        FROM public.telesales_task t
        WHERE created_at >= '${fromDateUtc}' AND created_at < '${toDateUtc}'
			    AND t.assigned_user_id IS NOT NULL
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
      )
      SELECT 
        COALESCE(t.created_date, o.created_date, a.created_date) AS created_date,
        COALESCE(a.spend, 0) AS spend,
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
      FULL OUTER JOIN order_daily o ON t.created_date = o.created_date
      FULL OUTER JOIN ad_spend_daily a ON COALESCE(t.created_date, o.created_date) = a.created_date
      WHERE COALESCE(t.created_date, o.created_date, a.created_date) IS NOT NULL
      ORDER BY created_date ASC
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
    console.log(combinedResults);
    // Tạo map từ kết quả query
    const resultMap = new Map<
      string,
      {
        spend: number;
        messaging: number;
        initiateCheckout: number;
        purchase: number;
        newContactCount: number;
        oldContactCount: number;
        newOrderCount: number;
        oldOrderCount: number;
        newRevenue: number;
        oldRevenue: number;
        totalRevenue: number;
      }
    >();
    combinedResults.forEach((row) => {
      const normalizedDate =
        this.reportHelperService.normalizeDateValue(row.created_date) ||
        row.created_date;
      resultMap.set(normalizedDate, {
        spend: parseFloat(String(row.spend ?? "0")) || 0,
        messaging: parseInt(String(row.messaging ?? "0"), 10) || 0,
        initiateCheckout: parseInt(String(row.initiate_checkout ?? "0"), 10) || 0,
        purchase: parseInt(String(row.purchase ?? "0"), 10) || 0,
        newContactCount: parseInt(String(row.new_contact_count ?? "0"), 10) || 0,
        oldContactCount: parseInt(String(row.old_contact_count ?? "0"), 10) || 0,
        newOrderCount: parseInt(String(row.new_order_count ?? "0"), 10) || 0,
        oldOrderCount: parseInt(String(row.old_order_count ?? "0"), 10) || 0,
        newRevenue: parseFloat(String(row.new_revenue ?? "0")) || 0,
        oldRevenue: parseFloat(String(row.old_revenue ?? "0")) || 0,
        totalRevenue: parseFloat(String(row.total_revenue ?? "0")) || 0,
      });
    });

    // Tạo response với tất cả các ngày trong range
    const data = dateList.map((date) => {
      const row = resultMap.get(date);
      return {
        date,
        spend: row?.spend ?? 0,
        messaging: row?.messaging ?? 0,
        initiateCheckout: row?.initiateCheckout ?? 0,
        purchase: row?.purchase ?? 0,
        newContactCount: row?.newContactCount ?? 0,
        oldContactCount: row?.oldContactCount ?? 0,
        newOrderCount: row?.newOrderCount ?? 0,
        oldOrderCount: row?.oldOrderCount ?? 0,
        newRevenue: row?.newRevenue ?? 0,
        oldRevenue: row?.oldRevenue ?? 0,
        totalRevenue: row?.totalRevenue ?? 0,
      };
    });

    return {
      range,
      data,
    };
  }
}
