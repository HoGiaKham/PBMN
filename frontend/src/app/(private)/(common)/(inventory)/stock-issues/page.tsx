"use client"

import { useMemo, useState } from "react"
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import PageHeader from "@/components/common/PageHeader"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import Badge from "@/components/common/Badge"
import { LuFileOutput, LuEye } from "react-icons/lu"

// 1. TYPE DEFINITION
type StockIssue = {
  id: number
  name: string
  reason: string
  date: string
  total: number
  status: string
}

// 2. MOCK DATA
const MOCK_DATA: StockIssue[] = [
  { id: 1, name: "PX001", reason: "Xuất bán hàng", date: "20/01/2026", total: 2500000, status: "completed" },
  { id: 2, name: "PX002", reason: "Xuất hủy hỏng", date: "21/01/2026", total: 500000, status: "completed" },
  { id: 3, name: "PX003", reason: "Chuyển kho chi nhánh", date: "22/01/2026", total: 0, status: "pending" },
]

export default function StockIssuesPage() {
  const [page, setPage] = useState(1)
  const limit = 10

  // 3. CẤU HÌNH CỘT
  const columns: DataColumn<StockIssue>[] = useMemo(() => [
    {
      key: "action",
      label: "Hành động",
      className: "w-[100px] text-center",
      render: () => (
        <div className="flex justify-center">
          <SingleIconButton 
            icon={<LuEye size={18} />} 
            variant="primary" 
            title="Xem chi tiết"
            onClick={() => alert("Xem chi tiết phiếu")}
          />
        </div>
      )
    },
    { 
      key: "code", 
      label: "Tên phiếu xuất", 
      render: (_, row) => <span className="font-bold text-primary">{row.name}</span> 
    },
    { 
      key: "reason", 
      label: "Lý do xuất", 
      render: (_, row) => <div>{row.reason}</div> 
    },
    { 
      key: "date", 
      label: "Ngày xuất", 
      render: (_, row) => <div>{row.date}</div> 
    },
    { 
      key: "status", 
      label: "Trạng thái",
      render: (_, row) => {
        if (row.status === 'completed') return <Badge colorClasses="bg-green-100 text-green-700">Hoàn thành</Badge>
        return <Badge colorClasses="bg-yellow-100 text-yellow-700">Chờ xử lý</Badge>
      }
    },
    { 
      key: "total", 
      label: "Tổng tiền", 
      className: "text-right font-medium",
      render: (_, row) => row.total.toLocaleString() + " đ" 
    },
  ], [page])

  return (
    <section>
      <PageHeader 
        title="Quản lý phiếu xuất kho"
        subTitle="Danh sách phiếu xuất hàng khỏi kho"
        icon={<LuFileOutput size={24} className="text-primary"/>}
        actions={[
             { label: "Tạo phiếu xuất", onClick: () => {} }
        ]}
      />

      <div className="p-content">
        <div className="bg-white rounded-lg border border-line">
          <DataTable 
            data={MOCK_DATA}
            columns={columns}
            page={page}
            limit={limit}
            totalItems={MOCK_DATA.length}
            onPageChange={setPage}
            loading={false}
          />
        </div>
      </div>
    </section>
  )
}