"use client"

import Button from "@/components/common/button/Button"
import { BASE_LABEL_CLASS, BaseTextInput } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import { type Option } from "@/components/common/form/dropdown/SelectDropdown"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { type UpsertColumnDto } from "@/features/table-config/dto/upsert-column.dto"
import { createColumn, updateColumn } from "@/features/table-config/services/column-service"
import {
  type ColumnDef,
  ColumnFormatEnum,
  type ColumnGroup,
  DataSourceEnum,
} from "@/features/table-config/types"
import { COLUMN_FORMAT_LABELS, DATA_SOURCE_OPTIONS } from "@/lib/shared/options"
import clsx from "clsx"
import { useEffect, useState } from "react"
import TagsEditor from "./TagsEditor"

type ColumnModalFormProps = {
  column?: ColumnDef
  groups?: ColumnGroup[]
  onClose: () => void
  onSuccess: () => void
}

export default function ColumnModalForm({
  column,
  groups = [],
  onClose,
  onSuccess,
}: ColumnModalFormProps) {
  const [key, setKey] = useState(column?.key || "")
  const [label, setLabel] = useState(column?.label || "")
  const [sources, setSources] = useState<DataSourceEnum[]>(
    column?.sources || [DataSourceEnum.INSIGHTS],
  )
  const [description, setDescription] = useState(column?.description || "")
  const [format, setFormat] = useState<ColumnFormatEnum>(column?.format || ColumnFormatEnum.TEXT)
  const [groupId, setGroupId] = useState<string>(column?.group?.id ?? groups[0]?.id ?? "")
  const [defaultWidth, setDefaultWidth] = useState(column?.defaultWidth || 120)
  const [enable, setEnable] = useState<boolean>(!!column?.enable)
  const [enableWorkflow, setEnableWorkflow] = useState<boolean>(!!column?.enableWorkflow)
  const [keys, setKeys] = useState<string[]>(column?.keys ?? [])

  const formatOptions: Option<ColumnFormatEnum>[] = Object.entries(COLUMN_FORMAT_LABELS).map(
    ([val, text]) => ({
      value: val as ColumnFormatEnum,
      label: text,
    }),
  )

  const groupOptions: Option<string>[] =
    groups?.map((g) => ({
      value: g.id,
      label: `${g.name} (${g.code})`,
    })) ?? []

  useEffect(() => {
    if (column?.group?.id) {
      setGroupId(column.group.id)
    } else if (!groupId && groups.length) {
      setGroupId(groups[0].id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [column?.group?.id, groups])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const resolvedGroupId = groupId || groups[0]?.id
    if (!resolvedGroupId) {
      alert("Vui lòng chọn nhóm cột")
      return
    }

    const payload: UpsertColumnDto = {
      key,
      label,
      description,
      format,
      sources,
      groupId: resolvedGroupId,
      defaultWidth,
      enable,
      enableWorkflow,
      keys,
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

  const handleToggleSource = (source: DataSourceEnum) => {
    setSources((prev) =>
      prev.includes(source) ? prev.filter((s) => s !== source) : [...prev, source],
    )
  }

  return (
    <div className="w-[900px] bg-white rounded-md">
      <form onSubmit={handleSubmit}>
        <div className="mb-4 px-4 pt-4">
          <BaseTextInput label="Key" required value={key} onChange={(v: string) => setKey(v)} />
        </div>

        <div className="mb-4 px-4">
          <BaseTextInput
            label="Tên hiển thị"
            required
            value={label}
            onChange={(v) => setLabel(v)}
          />
        </div>

        <div className="mb-4 px-4">
          <BaseTextInput
            label="Mô tả"
            value={description}
            onChange={(v: string) => setDescription(v)}
          />
        </div>

        <div className="px-4 grid grid-cols-[2fr_1fr_1fr] gap-2 mb-6 border-b border-line pb-6">
          <div>
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Nhóm cột</p>
            <AdvancedSelectDropdown
              label="Nhóm cột"
              options={groupOptions}
              value={groupId || undefined}
              onChange={(val) => setGroupId(val || "")}
              placeholder="Chọn nhóm"
            />
          </div>
          <div>
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Định dạng</p>
            <AdvancedSelectDropdown
              label="Định dạng"
              options={formatOptions}
              value={format}
              onChange={(val) => setFormat(val)}
              placeholder="Chọn định dạng"
            />
          </div>
          <div>
            <BaseTextInput
              label="Chiều rộng mặc định"
              type="number"
              min={50}
              value={String(defaultWidth)}
              onChange={(v: string) => setDefaultWidth(Number(v))}
            />
          </div>
        </div>

        <div className="mb-6 border-b border-line pb-6 px-4 ">
          <p className={clsx(BASE_LABEL_CLASS, "mb-2")}>Nguồn dữ liệu</p>
          <div className="flex items-center gap-2">
            {DATA_SOURCE_OPTIONS.map((source) => {
              const isChecked = sources.includes(source.value)
              return (
                <label
                  key={source.value}
                  className={clsx(
                    "flex items-center gap-2 px-3 py-1 rounded border text-[0.8rem] capitalize cursor-pointer transition-all max-w-max",
                    {
                      "bg-primary-bg border-primary text-primary font-semibold": isChecked,
                      "bg-slate-100 border-line text-slate-700 hover:border-slate-400 hover:bg-slate-200":
                        !isChecked,
                    },
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleToggleSource(source.value)}
                    className="hidden"
                  />
                  {source.label}
                </label>
              )
            })}
          </div>

          <div className="mt-4">
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Loại hành động</p>
            <TagsEditor value={keys} onChange={setKeys} />
          </div>
        </div>

        <div className="grid grid-cols-3 pb-6 border-b border-line px-4">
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

        <div className="flex justify-end gap-3 p-4">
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
