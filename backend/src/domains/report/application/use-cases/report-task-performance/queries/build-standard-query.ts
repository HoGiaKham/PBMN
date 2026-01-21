/**
 * Query builder cho TaskPerformanceDateFilterType.STANDARD (1: Chuẩn chung)
 * Tạm thời sử dụng query gốc, sẽ được điều chỉnh sau
 */

export interface BuildQueryParams {
  fromDateUtc: string;
  toDateUtc: string;
  filterOrderStatus: string;
  listUserIdFilter: string[];
  flowId?: string | null;
}

export function buildStandardQuery(params: BuildQueryParams): string {
  const { fromDateUtc, toDateUtc, filterOrderStatus, listUserIdFilter, flowId } = params;

  // Build flow_id filter clause if provided
  const userIds = listUserIdFilter.map(id => `'${id.replace(/'/g, "''")}'`).join(",");

  return `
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
        COALESCE(a.assigned_user_id, '00000000-0000-0000-0000-000000000000'::uuid) AS assigned_user_id,
        COUNT(*) AS all_contact,
        COUNT(*) FILTER (WHERE a.is_old_customer)  AS old_contact_count,
        COUNT(*) FILTER (WHERE NOT a.is_old_customer) AS new_contact_count
      FROM public.telesales_task a
        CROSS JOIN params p
        INNER JOIN user_with_null u ON u.id = COALESCE(a.assigned_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
      WHERE a.created_at >= p.start_time
        AND a.created_at <  p.end_time
        ${flowId ? `AND a.flow_id = '${flowId}'` : ""}
      GROUP BY COALESCE(a.assigned_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
    ),

    -- Lấy tổng số khách hàng cũ (khách hàng cũ đã từng mua hàng)
    contact_stat_old AS (
      SELECT
        COALESCE(a.assigned_user_id, '00000000-0000-0000-0000-000000000000'::uuid) AS assigned_user_id,
        COUNT(*) AS followup_count
      FROM public.telesales_task a
        JOIN public.telesales_task b
          ON (a.metadata::json ->> 'sourceTaskId')::uuid = b.id
        CROSS JOIN params p
        INNER JOIN user_with_null u ON u.id = COALESCE(a.assigned_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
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
      GROUP BY COALESCE(a.assigned_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
    ),

    -- Lấy dữ liệu sản phẩm đơn hàng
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

    -- Lấy dữ liệu đơn hàng thỏa điều kiện
    order_stat AS (
      SELECT
        b.id AS order_id,
        COALESCE(a.assigned_user_id, '00000000-0000-0000-0000-000000000000'::uuid) AS assigned_user_id,
        a.is_old_customer,
        b.total_amount
      FROM public.telesales_task a
        JOIN public.orders b ON a.order_id = b.id
        CROSS JOIN params p
        INNER JOIN user_with_null u ON u.id = COALESCE(a.assigned_user_id, '00000000-0000-0000-0000-000000000000'::uuid)
      WHERE b.created_at >= p.start_time
        AND b.created_at <  p.end_time
        AND b.order_status ${filterOrderStatus}
        ${flowId ? `AND a.flow_id = '${flowId}'` : ""}
    ),

    -- Lấy dữ liệu đơn hàng theo nhân viên
    user_order_stat AS (
      SELECT
        COALESCE(o.assigned_user_id, '00000000-0000-0000-0000-000000000000'::uuid) AS assigned_user_id,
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
        LEFT JOIN contact_stat a ON a.assigned_user_id = u.id
        LEFT JOIN contact_stat_old a1 ON a1.assigned_user_id = u.id
        LEFT JOIN user_order_stat b ON b.assigned_user_id = u.id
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
        LEFT JOIN contact_stat a ON a.assigned_user_id = u.id
        LEFT JOIN contact_stat_old a1 ON a1.assigned_user_id = u.id
        LEFT JOIN user_order_stat b ON b.assigned_user_id = u.id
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
}
