"use client"

import React from "react"
import { LuRotateCcw } from "react-icons/lu"
import clsx from "clsx"

// Components
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput" // Import SearchInput bạn vừa tạo (nhớ check đúng đường dẫn)

// Features & Types
import { type GetAllWarehousesParams, WarehouseStatus } from "@/features/inventory"

interface Props {
  filters: GetAllWarehousesParams
  onUpdate: (filters: Partial<GetAllWarehousesParams>) => void
  onReset: () => void
}

// Option cho Dropdown
const STATUS_OPTIONS = [
  { label: "Hoạt động", value: WarehouseStatus.ACTIVE },
  { label: "Tạm dừng", value: WarehouseStatus.INACTIVE },
]

export default function WarehouseFilter({ filters, onUpdate, onReset }: Props) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 animate-in fade-in duration-500 items-end">
      
      {/* 1. Tìm kiếm (Chiếm 8 phần - rộng hơn) */}
      <div className="col-span-1 md:col-span-8 lg:col-span-9">
        <label className="text-[0.8rem] font-semibold text-slate-700 mb-1.5 block">
          Tìm kiếm
        </label>
        <SearchInput
          placeholder="Tìm theo tên kho, mã kho..."
          defaultValue={filters.search || ""}
          // Component này đã có debounce sẵn bên trong, nên cứ truyền hàm update vào là được
          onChange={(val) => onUpdate({ search: val, page: 1 })}
          onSubmit={(val) => onUpdate({ search: val, page: 1 })}
          className="w-full"
        />
      </div>

      {/* 2. Trạng thái & Reset (Chiếm 4 phần - bên phải) */}
      <div className="col-span-1 md:col-span-4 lg:col-span-3">
        <label className="text-[0.8rem] font-semibold text-slate-700 mb-1.5 block">
          Trạng thái
        </label>
        <div className="flex items-center gap-2">
          {/* Dropdown */}
          <div className="flex-1">
            <DefaultSelectDropdown
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(opt) => onUpdate({ status: opt?.value, page: 1 })}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.value}
              placeholder="Tất cả"
              allowClear
            />
          </div>

          {/* Reset Button */}
          <button
            onClick={onReset}
            className={clsx(
              "h-[38px] w-[38px] min-w-[38px] flex items-center justify-center rounded-md border border-line bg-white",
              "text-slate-500 hover:text-primary hover:border-primary hover:bg-slate-50 transition-all",
              "active:scale-95 shadow-sm"
            )}
            title="Đặt lại bộ lọc"
          >
            <LuRotateCcw size={18} />
          </button>
        </div>
      </div>

    </div>
  )
}