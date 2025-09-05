"use client"

import Button from "@/components/common/button/Button"
import { BASE_LABEL_CLASS, BaseTextInput } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
import { Option } from "@/components/common/form/SelectDropdown"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { UpsertColumnDto } from "@/features/table-config/dto/upsert-column.dto"
import { createColumn, updateColumn } from "@/features/table-config/services/column-service"
import {
  COLUMN_FORMAT_LABELS,
  ColumnDef,
  ColumnFormat,
  ColumnGroup,
  DataSource,
} from "@/features/table-config/types"
import clsx from "clsx"
import { useState } from "react"

type ColumnModalFormProps = {
  column?: ColumnDef
  groups?: ColumnGroup[]
  onClose: () => void
  onSuccess: () => void
}

const sourceOptions: Option<DataSource>[] = Object.entries(DataSource).map(([, value]) => ({
  value: value as DataSource,
  label: value as string,
}))

export default function ColumnModalForm({
  column,
  groups = [],
  onClose,
  onSuccess,
}: ColumnModalFormProps) {
  const [key, setKey] = useState(column?.key || "")
  const [label, setLabel] = useState(column?.label || "")
  const [source, setSource] = useState<DataSource>(column?.source || DataSource.INSIGHTS)
  const [description, setDescription] = useState(column?.description || "")
  const [format, setFormat] = useState<ColumnFormat>(column?.format || ColumnFormat.TEXT)
  const [groupId, setGroupId] = useState<number>(column?.group?.id || groups[0]?.id || 0)
  const [defaultWidth, setDefaultWidth] = useState(column?.defaultWidth || 120)
  const [enable, setEnable] = useState<boolean>(!!column?.enable)
  const [enableWorkflow, setEnableWorkflow] = useState<boolean>(!!column?.enableWorkflow)

  const formatOptions: Option<ColumnFormat>[] = Object.entries(COLUMN_FORMAT_LABELS).map(
    ([val, text]) => ({
      value: val as ColumnFormat,
      label: text,
    }),
  )

  const groupOptions: Option<number>[] =
    groups?.map((g) => ({
      value: g.id,
      label: `${g.name} (${g.code})`,
    })) ?? []

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const payload: UpsertColumnDto = {
      key,
      label,
      description,
      format,
      source,
      groupId,
      defaultWidth,
      enable,
      enableWorkflow,
    }

    try {
      if (column) {
        await updateColumn(column.id, payload)
      } else {
        await createColumn(payload)
      }
      onSuccess()
      onClose()
    } catch (error) {
      console.error("Column save failed:", error)
      alert("Có lỗi xảy ra khi lưu cột")
    }
  }

  return (
    <div className="w-[900px] bg-white rounded-md">
      <h2 className="font-semibold border-b border-line px-4 py-2 text-md">
        {column ? "Cập nhật cột" : "Thêm cột mới"}
      </h2>

      <form onSubmit={handleSubmit} className="px-4 py-3">
        <div className="mb-4">
          <BaseTextInput label="Key" required value={key} onChange={(v: string) => setKey(v)} />
        </div>

        <div className="mb-4">
          <BaseTextInput
            label="Tên hiển thị"
            required
            value={label}
            onChange={(v) => setLabel(v)}
          />
        </div>

        <div className="mb-4">
          <BaseTextInput
            label="Mô tả"
            value={description}
            onChange={(v: string) => setDescription(v)}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="flex-1">
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Nguồn dữ liệu</p>
            <AdvancedSelectDropdown
              label="Nguồn dữ liệu"
              options={sourceOptions}
              value={source}
              onChange={(val) => setSource(val)}
              placeholder="Chọn nguồn dữ liệu"
            />
          </div>
          <div className="flex-1">
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Định dạng</p>
            <AdvancedSelectDropdown
              label="Định dạng"
              options={formatOptions}
              value={format}
              onChange={(val) => setFormat(val)}
              placeholder="Chọn định dạng"
            />
          </div>
        </div>

        <div className="mb-4">
          <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Nhóm cột</p>
          <AdvancedSelectDropdown
            label="Nhóm cột"
            options={groupOptions}
            value={groupId}
            onChange={(val) => setGroupId(val)}
            placeholder="Chọn nhóm"
          />
        </div>

        <div className="mb-4">
          <BaseTextInput
            label="Chiều rộng mặc định"
            type="number"
            min={50}
            value={String(defaultWidth)}
            onChange={(v: string) => setDefaultWidth(Number(v))}
          />
        </div>

        <div className="grid grid-cols-3 mb-6">
          <ToggleSwitch
            id="enable"
            name="enable"
            checked={enable}
            onChange={(val: boolean) => setEnable(val)}
            label="Hiển thị trong quản lý"
            className={clsx(BASE_LABEL_CLASS)}
          />
          <ToggleSwitch
            id="enableWorkflow"
            name="enableWorkflow"
            checked={enableWorkflow}
            onChange={(val: boolean) => setEnableWorkflow(val)}
            label="Kích hoạt cho Workflow"
            className={clsx(BASE_LABEL_CLASS)}
          />
        </div>


        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="px-6">
            {column ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}
