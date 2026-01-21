/**
 * Query builder cho TaskPerformanceDateFilterType.STANDARD (1: Chuẩn chung)
 * Tạm thời sử dụng query gốc, sẽ được điều chỉnh sau
 */

export interface BuildQueryParams {
  fromDateUtc: string;
  toDateUtc: string;
  userFilterClause: string;
  filterOrderStatus: string;
  listUserIdFilter: string[];
  flowId?: string | null;
}

export function buildStandardQuery(params: BuildQueryParams): string {
  const { fromDateUtc, toDateUtc, userFilterClause, filterOrderStatus, listUserIdFilter, flowId } = params;
  
  // Build flow_id filter clause if provided
  const flowIdFilterClause = flowId ? `AND a.flow_id = '${flowId.replace(/'/g, "''")}'` : "";

  return `
    WITH params AS ( 
      SELECT
        TIMESTAMP '${fromDateUtc}' AS start_time,
        TIMESTAMP '${toDateUtc}' AS end_time
    ),
    contact_stat AS (
      SELECT
        a.assigned_user_id,
        COUNT(*) AS all_contact,
        COUNT(*) FILTER (WHERE a.is_old_customer)  AS old_contact_count,
        COUNT(*) FILTER (WHERE NOT a.is_old_customer) AS new_contact_count
      FROM public.telesales_task a
      CROSS JOIN params p
      WHERE a.created_at >= p.start_time
        AND a.created_at <  p.end_time
        ${userFilterClause}
        ${flowIdFilterClause}
      GROUP BY a.assigned_user_id
    ),
    contact_stat_old AS (
      SELECT
        a.assigned_user_id,
        COUNT(*) AS followup_count
      FROM public.telesales_task a
      JOIN public.telesales_task b
        ON (a.metadata::json ->> 'sourceTaskId')::uuid = b.id
      CROSS JOIN params p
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
        ${userFilterClause}
        ${flowIdFilterClause}
      GROUP BY a.assigned_user_id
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
        a.assigned_user_id,
        a.is_old_customer,
        b.total_amount
      FROM public.telesales_task a
      JOIN public.orders b ON a.order_id = b.id
      CROSS JOIN params p
      WHERE b.created_at >= p.start_time
        AND b.created_at <  p.end_time
        AND b.order_status ${filterOrderStatus}
        ${userFilterClause}
        ${flowIdFilterClause}
    ),
    user_order_stat AS (
      SELECT
        o.assigned_user_id,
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
      GROUP BY o.assigned_user_id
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
      LEFT JOIN contact_stat a ON a.assigned_user_id = u.id
      LEFT JOIN contact_stat_old a1 ON a1.assigned_user_id = u.id
      LEFT JOIN user_order_stat b ON b.assigned_user_id = u.id
      WHERE u.is_active = true
        ${userFilterClause ? `AND u.id IN (${listUserIdFilter.map(id => `'${id.replace(/'/g, "''")}'`).join(",")})` : ""}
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
      LEFT JOIN contact_stat a ON a.assigned_user_id = u.id
      LEFT JOIN contact_stat_old a1 ON a1.assigned_user_id = u.id
      LEFT JOIN user_order_stat b ON b.assigned_user_id = u.id
      WHERE u.is_active = true
        ${userFilterClause ? `AND u.id IN (${listUserIdFilter.map(id => `'${id.replace(/'/g, "''")}'`).join(",")})` : ""}
      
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
}
