"use client"

import { useMemo, useState } from "react"
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import PageHeader from "@/components/common/PageHeader"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import Badge from "@/components/common/Badge"
import { LuFileInput, LuEye } from "react-icons/lu" 

type StockEntry = {
  id: number
  name: string
  reason: string
  date: string
  total: number
  status: string
}

const MOCK_DATA: StockEntry[] = [
  { id: 1, name: "PN001", reason: "Nhập hàng từ Samsung", date: "20/01/2026", total: 50000000, status: "completed" },
  { id: 2, name: "PN002", reason: "Nhập hoàn trả khách lẻ", date: "21/01/2026", total: 12500000, status: "pending" },
  { id: 3, name: "PN003", reason: "Nhập điều chuyển kho", date: "22/01/2026", total: 0, status: "cancelled" },
]

export default function StockEntriesPage() {
  const [page, setPage] = useState(1)
  const limit = 10

  const columns: DataColumn<StockEntry>[] = useMemo(() => [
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
      label: "Tên phiếu nhập", 
      render: (_, row) => <span className="font-bold text-primary">{row.name}</span> 
    },
    { 
      key: "reason", 
      label: "Lý do nhập", 
      render: (_, row) => <div>{row.reason}</div> 
    },
    { 
      key: "date", 
      label: "Ngày nhập", 
      render: (_, row) => <div>{row.date}</div> 
    },
    { 
      key: "status", 
      label: "Trạng thái",
      render: (_, row) => {
        if (row.status === 'completed') return <Badge colorClasses="bg-green-100 text-green-700">Hoàn thành</Badge>
        if (row.status === 'pending') return <Badge colorClasses="bg-yellow-100 text-yellow-700">Chờ xử lý</Badge>
        return <Badge colorClasses="bg-gray-100 text-gray-700">Đã hủy</Badge>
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
        title="Quản lý phiếu nhập kho"
        subTitle="Danh sách phiếu nhập hàng vào kho"
        icon={<LuFileInput size={24} className="text-primary"/>}
        actions={[
             { label: "Tạo phiếu nhập", onClick: () => {} }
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